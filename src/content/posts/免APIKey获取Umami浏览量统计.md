---
title: 免API Key获取Umami浏览量统计
published: 2026-12-02
description: '用公开分享令牌给自己的博客接入 Umami 浏览量统计，一分钱不花'
image: ''
tags: ["Umami","教程","api","Astro"]
category: 'Umami教程'
draft: false 
lang: 'zh-CN'
---

# 一、原本的免费版 API Key 方案不可用

**API 访问变成了付费功能。** Umami Cloud 目前的 Hobby 免费档给的是每月 10 万事件、1 个网站、6 个月数据留存，**不包含 API 访问**

> [!NOTE]
>
> 本站早期那篇《[Umami网站、文章浏览量统计](/posts/umami网站文章浏览量统计/)》用的就是 API Key 方案，目前已经失效

# 二、Umami 是什么

Umami 是一款开源、隐私优先的网站统计分析工具。

## 1. 核心功能

- **基础指标统计：** 实时追踪浏览量、访客数、跳出率及平均访问时长。
- **多维数据看板：** 自动分析访客的来源渠道、地理位置、使用的浏览器、操作系统及设备类型。
- **自定义事件：** 支持按钮点击、表单提交等交互行为的埋点追踪。
- **数据自持：** 支持自建部署，所有访问数据存储在自己的数据库中。

## 2. 使用体验

- **轻量高效：** 追踪脚本极小（约 2KB），对网站加载速度几乎无影响。
- **界面简洁：** 单页 Dashboard 设计，数据一目了然，无学习成本。
- **多站点管理：** 一个后台可同时监控多个网站。
- **共享报告：** 支持生成公开访问链接，方便向他人展示统计数据。

# 三、第一步：把数据埋进网站

## 1. 注册并添加网站

打开 [Umami Cloud](https://cloud.umami.is/)，有账号登录，没账号注册。进来之后右上角可以先把界面切成中文，再点 `+ 添加网站` 。

![添加网站](./assets/Umami网站、文章浏览量统计/image-20260305162325083.png)

添加完成后进入网站详情页，这里有两个东西要记住：

- **网站 ID**：形如 `8cb717a8-418f-4347-bea6-0eda398b8d65`
- **跟踪代码**：一段带 `data-website-id` 的 `<script>`

![网站ID与跟踪代码](./assets/Umami网站、文章浏览量统计/image-20260410150827363.png)

## 2. 把跟踪脚本放进 `<head>`

普通的多页站点，把这段代码丢进 `<head>` 就完事了：

```html title="Layout.astro"
<head>
    <title>我的网站</title>
    <script defer src="https://cloud.umami.is/script.js" data-website-id="你的-website-id"></script>
</head>
```

## 3. 确认数据进来了

回到 Umami 概览页，等几十秒刷一下，能看到曲线就说明埋点成功：

![数据概览](./assets/Umami网站、文章浏览量统计/image-20260305164106038.png)

几个指标别搞混，后面写代码会用到：

| 指标 | 含义 |
| --- | --- |
| `pageviews` 浏览量 | 页面被打开的总次数，刷新也算一次 |
| `visitors` 访客数 | 独立访客，同一个人多次访问算一个 |
| `visits` 访问次数 | 独立会话数，同一个人隔一段时间再来算新的一次 |
| `bounces` 跳出数 | 只看了一个页面就离开的会话数 |
| `totaltime` 停留时长 | 单位是秒 |

# 四、第二步：拿到分享 ID

## 1. 创建分享链接

进入网站详情页，往下拉到 `分享` 区块，点 `+ 添加` ，就会生成一条公开链接：

![创建分享链接](./assets/Umami网站、文章浏览量统计/image-20260305164558334.png)

形如：

```text
https://cloud.umami.is/share/QYWaRxT5WmLHT9p
```

**最后一段 `QYWaRxT5WmLHT9p` 就是 `shareId`**，后面所有请求都靠它。

> [!WARNING]
>
> 分享链接是**公开只读**的：任何拿到这个链接的人都能看你的流量数据。

## 2. 先手动跑通这条链路

别急着写代码，先用 curl 把两步验证一遍，心里有底。

**第一步：用 shareId 换 `websiteId` 和 `token`。**

```bash
curl "https://gateway-us.umami.is/api/share/QYWaRxT5WmLHT9p"
```

返回（token 太长，截断了）：

```json
{
  "shareId": "ea29017f-04a9-49e2-8ee3-7f0285ce9d3c",
  "shareType": 1,
  "websiteId": "8cb717a8-418f-4347-bea6-0eda398b8d65",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**第二步：带上令牌取整站数据。**

```bash
curl "https://gateway-us.umami.is/api/websites/8cb717a8-418f-4347-bea6-0eda398b8d65/stats?startAt=0&endAt=1799999999999" \
  -H "x-umami-share-token: 上一步拿到的-token" \
  -H "x-umami-share-context: 1"
```

返回：

```json
{
  "pageviews": 19,
  "visitors": 15,
  "visits": 15,
  "bounces": 13,
  "totaltime": 33,
  "comparison": { "pageviews": 1485, "visitors": 104, "visits": 179, "bounces": 37, "totaltime": 119694 }
}
```

**第三步：取文章维度数据**，只需要把路径换成 `metrics/expanded`：

```bash
curl "https://gateway-us.umami.is/api/websites/8cb717a8-418f-4347-bea6-0eda398b8d65/metrics/expanded?startAt=0&endAt=1799999999999&type=path&limit=500&search=%2Fposts%2F" \
  -H "x-umami-share-token: 上一步拿到的-token" \
  -H "x-umami-share-context: 1"
```

返回的是一个数组，每个路径一条：

```json
[
  { "name": "/posts/umami网站文章浏览量统计/", "pageviews": 12, "visitors": 9, "visits": 9, "bounces": 0, "totaltime": 0 }
]
```

几个参数和请求头的作用：

- `startAt` / `endAt`：起止时间，**毫秒级**时间戳。`startAt=0` 表示不限起始时间。
- `x-umami-share-token`：上一步换来的 JWT，**必带**。
- `x-umami-share-context: 1`：告诉服务端 `我这是分享上下文` ，**必带**，少一个就 401。
- `type=path`：按页面路径聚合。
- `search`：路径过滤，注意要 `encodeURIComponent` ，否则 `/posts/` 里的斜杠会被当成参数分隔符。

> [!NOTE]
>
> 网关是分区域的：美区 `gateway-us.umami.is` ，欧区 `gateway-eu.umami.is` 。注册时选的区域不同，域名也不同。另外 token 是签过名的 JWT，会过期，过期后重新走一次第一步即可。

# 五、第三步：写一个自己的统计代理

## 1. 为什么非要加中间层

三个理由：

1. **少一轮请求。** 前端直连要先换 token 再取数据，两跳；走自己的接口，前端只发一次请求。
2. **能缓存。** token 可以缓存 10 分钟，数据可以缓存 5 分钟，避免每个访客都把请求打到 Umami。
3. **好换、好关。** shareId 放环境变量里，换站点、换分享只改一处；哪天不想展示了，删掉变量即可，不用动前端代码。

本文的实现跑在 Astro 5 + Cloudflare Workers 上，一个 API Route 就够了。其他框架思路一样：Node/Express 写个 `/api/umami` 、Vercel 写个 `api/umami.ts` ，代码几乎照搬。

## 2. 新建 `src/pages/api/umami.ts`

```ts title="src/pages/api/umami.ts"
import type { APIRoute } from "astro";

// 关键：必须关闭预渲染，否则构建时就会执行，拿不到环境变量也没有网络
export const prerender = false;

const GATEWAY = "https://gateway-us.umami.is/api";

interface ShareInfo {
	websiteId: string;
	token: string;
	at: number;
}

// 令牌在 Worker 实例内缓存 10 分钟，避免每次请求都多打一次网关
let shareCache: ShareInfo | null = null;
const SHARE_TTL = 10 * 60 * 1000;

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store",
		},
	});

// 第一步：用 shareId 换 websiteId + token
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
	// 线上读 Cloudflare 运行时变量，本地读 .env
	const runtimeEnv = (locals as { runtime?: { env?: Record<string, string> } })?.runtime?.env ?? {};
	const shareId = runtimeEnv.UMAMI_SHARE_ID ?? import.meta.env.UMAMI_SHARE_ID;

	if (!shareId) {
		return json({ error: "缺少 UMAMI_SHARE_ID 环境变量" }, 500);
	}

	const type = url.searchParams.get("type") ?? "stats";
	const startAt = 0;
	const endAt = Date.now();

	try {
		const share = await getShare(shareId);
		const base = `${GATEWAY}/websites/${share.websiteId}`;

		const target =
			type === "pages"
				? `${base}/metrics/expanded?startAt=${startAt}&endAt=${endAt}&type=path&limit=500&search=${encodeURIComponent(url.searchParams.get("search") || "/posts/")}`
				: `${base}/stats?startAt=${startAt}&endAt=${endAt}`;

		const res = await fetch(target, {
			headers: {
				Accept: "application/json",
				"x-umami-share-token": share.token,
				"x-umami-share-context": "1",
			},
		});

		const body = await res.text();

		if (!res.ok) {
			// 令牌过期就清缓存，下次请求重新换
			shareCache = null;
			return json({ error: `Umami 返回 ${res.status}`, detail: body.slice(0, 500) }, res.status);
		}

		return new Response(body, {
			status: 200,
			headers: {
				"content-type": "application/json; charset=utf-8",
				// 浏览器侧缓存 5 分钟
				"cache-control": "public, max-age=300",
			},
		});
	} catch (error) {
		return json({ error: "获取 Umami 数据失败", detail: String(error) }, 502);
	}
};
```

这个接口对外只有两个形状：

- `/api/umami/?type=stats` → 整站汇总对象
- `/api/umami/?type=pages&search=/posts/` → 文章维度数组

## 3. 配置环境变量

本地建 `.env`：

```bash title=".env"
UMAMI_SHARE_ID=QYWaRxT5WmLHT9p
```

线上如果是 Cloudflare，进 Workers / Pages 的 **Settings → Variables and Secrets**，新增一个 `UMAMI_SHARE_ID`，类型选 **Secret**。

> [!WARNING]
>
> 别把 `.env` 提交到 Git。这个值虽然不算严格意义上的密钥，但换掉它等于换掉数据源，还是放环境变量里省心。

## 4. 验证

```bash
pnpm dev
# 然后访问
# http://localhost:4321/api/umami/?type=stats
```

看到 JSON 就说明整条链路通了。如果返回 502，先看  `detail` 字段——多半是 shareId 填错，或者分享被删了。

# 六、第四步：把数字显示到页面上

## 侧边栏的整站统计

```astro title="src/components/widget/Umami.astro"
---
import WidgetLayout from "./WidgetLayout.astro";
interface Props {
	class?: string;
	style?: string;
}
const { class: className, style } = Astro.props;
---

<WidgetLayout name="访问统计" id="umami-stats" isCollapsed={false} class={className} style={style}>
    <div class="flex flex-col gap-2 pb-2">
        <div class="flex justify-between items-center text-sm">
            <span>浏览量</span>
            <span id="umami-pageviews" class="font-bold">...</span>
        </div>
        <div class="flex justify-between items-center text-sm">
            <span>访问数</span>
            <span id="umami-visits" class="font-bold">...</span>
        </div>
        <div class="flex justify-between items-center text-sm">
            <span>访客数</span>
            <span id="umami-visitors" class="font-bold">...</span>
        </div>
    </div>
</WidgetLayout>

<script>
    const STATS_URL = '/api/umami/?type=stats';

    fetch(STATS_URL, { headers: { Accept: 'application/json' } })
        .then(res => {
            if (!res.ok) throw new Error('API 返回错误状态: ' + res.status);
            return res.json();
        })
        .then(data => {
            const format = (n: number) => new Intl.NumberFormat('en-US').format(n || 0);

            const pageviews = document.getElementById('umami-pageviews');
            if (pageviews) pageviews.innerText = format(data.pageviews);

            const visits = document.getElementById('umami-visits');
            if (visits) visits.innerText = format(data.visits);

            const visitors = document.getElementById('umami-visitors');
            if (visitors) visitors.innerText = format(data.visitors);
        })
        .catch(err => {
            console.error('获取 Umami 统计数据失败:', err);
            document.getElementById('umami-pageviews')!.innerText = '获取失败';
        });
</script>
```

> [!TIP]
>
> 外层 `WidgetLayout` 是本站主题自带的侧边栏卡片容器，你的主题没有的话，换成任意 `div` 即可，样式自己写。如果主题里有数字滚动动画的工具（比如 `animateValue` ），把直接赋值换过去会更好看。

# 七、总结

整套方案的思路其实很朴素：**把官方分享页背后的那条只读链路搬到自己的服务端**。

不花钱、不暴露密钥、数字还能自动更新。

后面如果想把统计做得更有意思，这套接口还能继续用：比如做一个 `热门文章 Top 10` 列表（按 `pageviews` 排序取前十条）、给 RSS 或 OG 图动态写上阅读量，或者干脆把整份数据落进自己的数据库做长期留存，毕竟免费档只存 6 个月。

参考文档：

- [网站统计 API](https://umami.is/docs/api/website-stats)
- [在应用中嵌入分析数据](https://umami.is/docs/guides/embed-analytics-in-your-app)
- [Umami 定价](https://umami.is/pricing)
- [Umami 中文文档](https://umami.zhcndoc.com/docs/api/website-stats)
