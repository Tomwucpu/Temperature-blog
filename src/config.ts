import likeMusic from "./assets/music/like.json";
import type {
	ExpressiveCodeConfig,
	GiscusConfig,
	LicenseConfig,
	MusicConfig,
	NavBarConfig,
	ProfileConfig,
	SiteConfig,
} from "./types/config";
import { LinkPreset } from "./types/config";

export const siteConfig: SiteConfig = {
	title: "Temperature",
	subtitle: "blog",
	lang: "zh_CN", // Language code, e.g. 'en', 'zh_CN'
	themeColor: {
		hue: 250, // Default hue for the theme color, from 0 to 360. e.g. red: 0, teal: 200, cyan: 250, pink: 345
		fixed: false, // Hide the theme color picker for visitors
	},
	banner: {
		enable: false,
		src: "assets/images/demo-banner.png", // Relative to the /src directory. Relative to the /public directory if it starts with '/'
		position: "center", // Equivalent to object-position, only supports 'top', 'center', 'bottom'. 'center' by default
		credit: {
			enable: false, // Display the credit text of the banner image
			text: "", // Credit text to be displayed
			url: "", // (Optional) URL link to the original artwork or artist's page
		},
	},
	toc: {
		enable: true, // Display the table of contents on the right side of the post
		depth: 2, // Maximum heading depth to show in the table, from 1 to 3
	},
	favicon: [
		// Leave this array empty to use the default favicon
		{
			src: "/favicon/iron.jpg", // Path of the favicon, relative to the /public directory
			//theme: "light", // (Optional) Either 'light' or 'dark', set only if you have different favicons for light and dark mode
			sizes: "32x32", // (Optional) Size of the favicon, set only if you have favicons of different sizes
		},
	],
};

export const navBarConfig: NavBarConfig = {
	links: [
		LinkPreset.Home,
		LinkPreset.Archive,
		LinkPreset.About,
		{
			name: "友链",
			url: "/friends/",
		},
		{
			name: "工具",
			children: [
				{
					name: "活动日历",
					url: "https://tool.temperaturetw.top",
					external: true,
				},
				{
					name: "图床",
					url: "https://image.temperaturetw.top",
					external: true,
				}
			],
		},
		{
			name: "GitHub",
			url: "https://github.com/Tomwucpu/Temperature", // Internal links should not include the base path, as it is automatically added
			external: true, // Show an external link icon and will open in a new tab
		},
		{
			name: "统计",
			url: "https://cloud.umami.is/analytics/us/share/GNsR97lrkEzRdF9l",
			external: true,
		},
	],
};

export const profileConfig: ProfileConfig = {
	avatar: "assets/images/avatar.jpg", // Relative to the /src directory. Relative to the /public directory if it starts with '/'
	name: "Tomwucpu",
	bio: "相信明天会更美好",
	links: [
		{
			name: "bilibili",
			icon: "fa6-brands:bilibili", // Visit https://icones.js.org/ for icon codes
			// You will need to install the corresponding icon set if it's not already included
			// `pnpm add @iconify-json/<icon-set-name>`
			url: "https://space.bilibili.com/358882311?spm_id_from=333.1007.0.0",
		},
		{
			name: "GitHub",
			icon: "fa6-brands:github",
			url: "https://github.com/Tomwucpu?tab=repositories",
		},
	],
};

export const licenseConfig: LicenseConfig = {
	enable: true,
	name: "CC BY-NC-SA 4.0",
	url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
};

export const giscusConfig: GiscusConfig = {
	enable: true,
	repo: "Tomwucpu/Temperature-blog-comment",
	repoId: "R_kgDORcFL9A",
	category: "Announcements",
	categoryId: "DIC_kwDORcFL9M4C3fwY",
	mapping: "pathname",
	strict: "0",
	reactionsEnabled: "1",
	emitMetadata: "0",
	inputPosition: "top",
	lang: "zh-CN",
	lazyLoading: true,
	lightTheme: "light",
	darkTheme: "dark",
};

export const expressiveCodeConfig: ExpressiveCodeConfig = {
	// Note: Some styles (such as background color) are being overridden, see the astro.config.mjs file.
	// Please select a dark theme, as this blog theme currently only supports dark background color
	theme: "github-dark",
};

export const musicConfig: MusicConfig = {
	enable: true,
	autoplay: false,
	volume: 0.5,
	// 从like.json中读取音乐列表数据并映射所需字段
	list: likeMusic.songs.map(
		(song: {
			title: string;
			artist: string;
			song_id: number;
			cover_url: string;
		}) => ({
			title: song.title,
			artist: song.artist,
			// 拼接网易云音乐的外部播放链接
			url: `https://music.163.com/song/media/outer/url?id=${song.song_id}.mp3`,
			cover: song.cover_url,
		}),
	),
};
