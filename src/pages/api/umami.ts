import type { APIRoute } from "astro";

// 该路由需要在 Cloudflare Worker 运行时执行（不要预渲染成静态文件）
export const prerender = false;

/**
 * 走「公开分享链接」的只读接口，不需要付费的 API Key。
 *
 * 原理（与 Umami 官方分享页 cloud.umami.is/share/{shareId} 完全一致）：
 *   1. GET  {GATEWAY}/share/{shareId}  ->  { websiteId, token }
 *   2. GET  {GATEWAY}/websites/{websiteId}/stats?...            请求头带
 *      GET  {GATEWAY}/websites/{websiteId}/metrics/expanded?...   x-umami-share-token / x-umami-share-context
 *
 * shareId 就是导航栏「统计」里那个分享链接的末段，本身就是公开的，不需要任何密钥。
 */
const GATEWAY = "https://gateway-us.umami.is/api";
const DEFAULT_SHARE_ID = "GNsR97lrkEzRdF9l";
const DEFAULT_POSTS_SEARCH = "/posts/";

interface UmamiEnv {
	UMAMI_SHARE_ID?: string;
}

interface ShareInfo {
	websiteId: string;
	token: string;
	at: number;
}

// 分享信息（含 token）在 Worker 实例内缓存，避免每次渲染都多打一次网关
let shareCache: ShareInfo | null = null;
const SHARE_TTL = 10 * 60 * 1000;

// 仅用于错误信息返回，不缓存，避免把失败结果缓存 5 分钟
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store",
		},
	});

const readEnv = (locals: unknown): UmamiEnv => {
	const runtimeEnv = (locals as { runtime?: { env?: UmamiEnv } })?.runtime?.env ?? {};
	const buildEnv = import.meta.env as unknown as Record<string, string | undefined>;
	return {
		UMAMI_SHARE_ID: runtimeEnv.UMAMI_SHARE_ID ?? buildEnv.UMAMI_SHARE_ID,
	};
};

const getShare = async (shareId: string): Promise<ShareInfo> => {
	if (shareCache && Date.now() - shareCache.at < SHARE_TTL) {
		return shareCache;
	}

	const res = await fetch(`${GATEWAY}/share/${shareId}`, {
		headers: { Accept: "application/json" },
	});

	if (!res.ok) {
		throw new Error(`分享链接无效或已关闭（HTTP ${res.status}）`);
	}

	const data = (await res.json()) as { websiteId?: string; token?: string };

	if (!data.websiteId || !data.token) {
		throw new Error("分享接口未返回 websiteId / token");
	}

	shareCache = { websiteId: data.websiteId, token: data.token, at: Date.now() };
	return shareCache;
};

export const GET: APIRoute = async ({ url, locals }) => {
	const shareId = readEnv(locals).UMAMI_SHARE_ID || DEFAULT_SHARE_ID;
	const type = url.searchParams.get("type") ?? "stats";
	const startAt = 0;
	const endAt = Date.now();

	try {
		const share = await getShare(shareId);

		let target: string;
		if (type === "pages") {
			// 文章维度：返回 [{ name, pageviews, visitors, visits, ... }]
			const search = url.searchParams.get("search") || DEFAULT_POSTS_SEARCH;
			target = `${GATEWAY}/websites/${share.websiteId}/metrics/expanded?startAt=${startAt}&endAt=${endAt}&type=path&limit=500&search=${encodeURIComponent(search)}`;
		} else {
			// 整站维度：返回 { pageviews, visitors, visits, bounces, totaltime }
			target = `${GATEWAY}/websites/${share.websiteId}/stats?startAt=${startAt}&endAt=${endAt}`;
		}

		const res = await fetch(target, {
			headers: {
				Accept: "application/json",
				"x-umami-share-token": share.token,
				"x-umami-share-context": "1",
			},
		});

		const body = await res.text();

		if (!res.ok) {
			// token 过期时清掉缓存，下次请求重新换取
			shareCache = null;
			return json({ error: `Umami 返回 ${res.status}`, detail: body.slice(0, 500) }, res.status);
		}

		return new Response(body, {
			status: 200,
			headers: {
				"content-type": "application/json; charset=utf-8",
				// 浏览器侧缓存 5 分钟，避免每次刷新都打网关
				"cache-control": "public, max-age=300",
			},
		});
	} catch (error) {
		return json({ error: "获取 Umami 数据失败", detail: String(error) }, 502);
	}
};
