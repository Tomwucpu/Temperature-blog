<script lang="ts">
import Icon from "@iconify/svelte";
import { onMount, tick } from "svelte";
import { fly, slide } from "svelte/transition";
import { musicConfig } from "@/config";

let isOpen = false;
let isListOpen = false;
let isPlaying = false;
let volume = musicConfig.volume || 0.5;
let lastVolume = volume > 0 ? volume : 0.5;
let currentTime = 0;
let duration = 0;
let currentIndex = 0;
// 播放模式：0 - 列表循环，1 - 随机播放，2 - 单曲循环
let playMode = 0;
const playModes = [
	{ icon: "material-symbols:repeat-rounded", label: "列表循环" },
	{ icon: "material-symbols:shuffle-rounded", label: "随机播放" },
	{ icon: "material-symbols:repeat-one-rounded", label: "单曲循环" },
];
let errorCount = 0; // 用于防止全是无效链接导致无限循环
let audioElement!: HTMLAudioElement;
let listElement!: HTMLDivElement;

$: currentMusic = musicConfig.list[currentIndex];
$: progressPercent =
	duration > 0 ? Math.round((currentTime / duration) * 10000) / 100 : 0;
$: volumePercent = Math.round(volume * 100);

// Initialize
onMount(() => {
	if (
		musicConfig.autoplay &&
		musicConfig.enable &&
		musicConfig.list.length > 0
	) {
		// Autoplay may be blocked by browsers until user interaction
		audioElement.play().catch((e) => console.warn("Autoplay blocked:", e));
	}
});

function togglePanel() {
	isOpen = !isOpen;
	if (!isOpen) {
		isListOpen = false; // 关闭面板时同时收起播放列表
	}
}

function togglePlay() {
	if (isPlaying) {
		audioElement.pause();
	} else {
		audioElement.play();
	}
}

function handlePlay() {
	isPlaying = true;
	errorCount = 0; // 成功播放时重置错误计数
}

function handlePause() {
	isPlaying = false;
}

function togglePlayMode() {
	playMode = (playMode + 1) % 3;
}

function resetProgress() {
	currentTime = 0;
	duration = 0;
}

function playNext(forcePlay = false, isEndedEvent = false) {
	if (isEndedEvent && playMode === 2) {
		// 单曲循环并且是自然结束时，重新播放当前歌曲
		audioElement.currentTime = 0;
		audioElement.play().catch((e) => console.warn("play err:", e));
		return;
	}

	if (playMode === 1) {
		// 随机播放
		const nextIndex = Math.floor(Math.random() * musicConfig.list.length);
		currentIndex =
			nextIndex !== currentIndex
				? nextIndex
				: (nextIndex + 1) % musicConfig.list.length; // 避免随机到同一首
	} else {
		// 列表循环/单曲循环被主动点击下一首时
		currentIndex = (currentIndex + 1) % musicConfig.list.length;
	}
	resetProgress();

	setTimeout(() => {
		if (isPlaying || forcePlay) {
			audioElement.play().catch((e) => console.warn("play err:", e));
		}
	}, 0);
}

function playPrev() {
	if (playMode === 1) {
		// 随机播放
		const nextIndex = Math.floor(Math.random() * musicConfig.list.length);
		currentIndex =
			nextIndex !== currentIndex
				? nextIndex
				: (nextIndex + 1) % musicConfig.list.length;
	} else {
		currentIndex =
			(currentIndex - 1 + musicConfig.list.length) % musicConfig.list.length;
	}

	resetProgress();

	setTimeout(() => {
		if (isPlaying) {
			audioElement.play().catch((e) => console.warn("play err:", e));
		}
	}, 0);
}

function handleEnded() {
	playNext(true, true);
}

function handleError() {
	if (errorCount >= musicConfig.list.length) {
		isPlaying = false;
		return; // 所有歌曲都无法播放，停止自动跳过
	}
	errorCount++;
	console.warn(`Failed to play: ${currentMusic.title}, skipping to next.`);
	playNext(isPlaying); // 如果之前是在播放状态报错的就继续播下一首，否则只静默切歌
}

function setTime(e: Event) {
	const target = e.target as HTMLInputElement;
	audioElement.currentTime = Number.parseFloat(target.value);
}

function setVolume(e: Event) {
	const target = e.target as HTMLInputElement;
	volume = Number.parseFloat(target.value);
	audioElement.volume = volume;
	if (volume > 0) lastVolume = volume;
}

function toggleMute() {
	volume = volume > 0 ? 0 : lastVolume || 0.5;
	audioElement.volume = volume;
}

function playTrack(index: number) {
	if (index !== currentIndex) resetProgress();
	currentIndex = index;
	// Audio will change src because of reactivity on `currentMusic.url`
	// Auto play when selecting a track
	setTimeout(() => {
		audioElement.play();
	}, 0);
}

function formatTime(seconds: number) {
	if (Number.isNaN(seconds) || seconds < 0) return "0:00";
	const mins = Math.floor(seconds / 60);
	const secs = Math.floor(seconds % 60);
	return `${mins}:${secs.toString().padStart(2, "0")}`;
}

async function scrollToCurrent() {
	if (!isListOpen) {
		isListOpen = true; // 点击定位按钮时如果列表未打开自动打开
	}
	await tick(); // 等待 DOM 更新挂载列表元素
	if (listElement) {
		const activeItem = listElement.children[currentIndex] as HTMLElement;
		if (activeItem) {
			activeItem.scrollIntoView({ behavior: "smooth", block: "center" });
		}
	}
}
</script>

{#if musicConfig.enable && musicConfig.list.length > 0}
	<!-- Hidden audio tag -->
	<audio
		bind:this={audioElement}
		src={currentMusic.url}
		on:play={handlePlay}
		on:pause={handlePause}
		on:ended={handleEnded}
		on:error={handleError}
		on:timeupdate={() => (currentTime = audioElement.currentTime)}
		on:durationchange={() => (duration = audioElement.duration)}
		volume={volume}
	></audio>

	<!-- Global positioning -->
	<div class="fixed bottom-6 left-6 z-[100] font-sans flex flex-col items-start">
		<!-- Playlist panel (above player) -->
		{#if isOpen && isListOpen}
			<div
				transition:slide={{ duration: 280, axis: "y" }}
				class="player-panel mb-2.5 w-[min(344px,calc(100vw-2.5rem))] overflow-hidden rounded-[var(--radius-large)]"
			>
				<div class="flex items-center justify-between pb-2 pl-3 pr-2 pt-2.5">
					<div
						class="flex items-baseline gap-1.5 text-[11.5px] font-semibold text-black/80 dark:text-white/90"
					>
						播放列表
						<span
							class="text-[9.5px] font-normal text-black/40 dark:text-white/40"
							>共 {musicConfig.list.length} 首</span
						>
					</div>
					<div class="flex items-center gap-0.5">
						<button
							class="player-icon-btn player-icon-btn--sm"
							on:click={scrollToCurrent}
							title="定位当前播放"
							aria-label="定位当前播放"
						>
							<Icon icon="material-symbols:my-location-rounded" />
						</button>
						<button
							class="player-icon-btn player-icon-btn--sm"
							on:click={() => (isListOpen = false)}
							title="收起列表"
							aria-label="收起列表"
						>
							<Icon icon="material-symbols:close-rounded" />
						</button>
					</div>
				</div>

				<div
					bind:this={listElement}
					class="player-scroll max-h-[min(210px,40vh)] overflow-y-auto overscroll-contain px-2 pb-2"
					on:wheel={(e) => e.stopPropagation()}
					on:touchmove={(e) => e.stopPropagation()}
				>
					{#each musicConfig.list as track, i}
						<button
							class="track-row"
							class:is-active={i === currentIndex}
							on:click={() => playTrack(i)}
							aria-current={i === currentIndex}
						>
							<span
								class="flex h-3 items-center justify-center text-[9.5px] tabular-nums text-black/40 dark:text-white/35"
							>
								{#if i === currentIndex}
									<span class="mini-eq" class:is-on={isPlaying}>
										<i></i><i></i><i></i>
									</span>
								{:else}
									{String(i + 1).padStart(2, "0")}
								{/if}
							</span>
							<span
								class="truncate text-[12.5px] text-black/65 dark:text-white/70"
								class:track-title-active={i === currentIndex}
								>{track.title}</span
							>
							<span
								class="max-w-[96px] truncate text-[10px] text-black/40 dark:text-white/35"
								class:track-artist-active={i === currentIndex}
								>{track.artist}</span
							>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Main player card -->
		{#if isOpen}
			<div
				transition:fly={{ y: 16, duration: 260 }}
				class="player-panel w-[min(344px,calc(100vw-2.5rem))] rounded-[var(--radius-large)] px-4 pb-3.5 pt-4"
			>
				<div class="relative z-[1]">
					<!-- Header -->
					<div class="flex items-center gap-3">
						<div
							class="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/10 shadow-lg dark:bg-white/10"
						>
							{#if currentMusic.cover}
								<img
									src={currentMusic.cover}
									alt="cover"
									class="h-full w-full object-cover"
								/>
							{:else}
								<div class="flex h-full w-full items-center justify-center">
									<Icon
										icon="material-symbols:music-note-rounded"
										class="text-2xl opacity-50"
									/>
								</div>
							{/if}
						</div>

						<div class="min-w-0 flex-1">
							<h3
								class="truncate text-[15.5px] font-semibold leading-tight tracking-[-0.01em] text-black/90 dark:text-white/95"
							>
								{currentMusic.title}
							</h3>
							<p class="mt-1 truncate text-xs text-black/55 dark:text-white/60">
								{currentMusic.artist}
							</p>
						</div>

						<div class="eq-bars mb-0.5 self-end" class:is-on={isPlaying}>
							<i></i><i></i><i></i>
						</div>
					</div>

					<!-- Progress -->
					<div class="player-progress-wrap mt-4">
						<input
							type="range"
							class="player-progress"
							min="0"
							max={duration || 100}
							value={currentTime}
							on:input={setTime}
							style={`--p:${progressPercent}%`}
							aria-label="播放进度"
						/>
						<div
							class="mt-0.5 flex justify-between text-[10.5px] tabular-nums tracking-[0.04em] text-black/40 dark:text-white/45"
						>
							<span class="text-black/55 dark:text-white/60"
								>{formatTime(currentTime)}</span
							>
							<span>{formatTime(duration)}</span>
						</div>
					</div>

					<!-- Transport -->
					<div class="mt-2 flex items-center justify-between px-1">
						<button
							class="player-icon-btn"
							class:is-active={playMode !== 0}
							on:click={togglePlayMode}
							title={playModes[playMode].label}
							aria-label="播放模式：{playModes[playMode].label}"
						>
							<Icon icon={playModes[playMode].icon} />
						</button>

						<button
							class="player-icon-btn"
							on:click={() => playPrev()}
							title="上一首"
							aria-label="上一首"
						>
							<Icon icon="material-symbols:skip-previous-rounded" />
						</button>

						<button
							class="play-btn"
							on:click={togglePlay}
							title={isPlaying ? "暂停" : "播放"}
							aria-label={isPlaying ? "暂停" : "播放"}
						>
							<Icon
								icon={isPlaying
									? "material-symbols:pause-rounded"
									: "material-symbols:play-arrow-rounded"}
							/>
						</button>

						<button
							class="player-icon-btn"
							on:click={() => playNext(true)}
							title="下一首"
							aria-label="下一首"
						>
							<Icon icon="material-symbols:skip-next-rounded" />
						</button>

						<button
							class="player-icon-btn"
							class:is-active={isListOpen}
							on:click={() => (isListOpen = !isListOpen)}
							title="播放列表"
							aria-label="播放列表"
							aria-expanded={isListOpen}
						>
							<Icon icon="material-symbols:queue-music-rounded" />
						</button>
					</div>

					<div class="player-divider"></div>

					<!-- Volume + meta -->
					<div class="flex min-h-[26px] items-center justify-between gap-3">
						<div class="flex items-center gap-1.5">
							<button
								class="player-icon-btn player-icon-btn--sm"
								on:click={toggleMute}
								title={volume === 0 ? "取消静音" : "静音"}
								aria-label={volume === 0 ? "取消静音" : "静音"}
							>
								<Icon
									icon={volume === 0
										? "material-symbols:volume-off-rounded"
										: "material-symbols:volume-up-rounded"}
								/>
							</button>
							<input
								type="range"
								class="player-volume"
								min="0"
								max="1"
								step="0.01"
								value={volume}
								on:input={setVolume}
								style={`--p:${volumePercent}%`}
								aria-label="音量"
							/>
						</div>

						<div
							class="flex items-center gap-1.5 whitespace-nowrap text-[10.5px] tabular-nums tracking-[0.02em] text-black/40 dark:text-white/40"
						>
							<span>{playModes[playMode].label}</span>
							<span class="opacity-60">·</span>
							<span>
								<b class="font-semibold text-black/55 dark:text-white/60"
									>{currentIndex + 1}</b
								>/{musicConfig.list.length}
							</span>
						</div>
					</div>
				</div>
			</div>
		{/if}

		<!-- Floating launcher -->
		<button
			class="launcher mt-3"
			on:click={togglePanel}
			aria-label={isOpen ? "收起播放器" : "展开播放器"}
		>
			{#if currentMusic.cover}
				<img
					src={currentMusic.cover}
					alt="cover"
					class="absolute inset-0 h-full w-full object-cover opacity-50"
					class:launcher-spin={isPlaying}
				/>
			{/if}
			<span class="launcher-icon relative z-[1]">
				<Icon icon="material-symbols:music-note-rounded" class="text-xl" />
			</span>
			<span class="launcher-badge" class:is-on={isPlaying}>
				<i></i><i></i><i></i>
			</span>
		</button>
	</div>
{/if}

<style>
	/* 面板：顶部叠一层主题色微光，提升与页面背景的分离度 */
	.player-panel {
		position: relative;
		isolation: isolate;
		/* 悬浮在正文之上，需要比普通卡片更实、更亮，避免透字与糊成一团 */
		background: rgba(255, 255, 255, 0.92);
		border: 1px solid rgba(22, 26, 60, 0.08);
		backdrop-filter: blur(18px) saturate(1.1);
		-webkit-backdrop-filter: blur(18px) saturate(1.1);
		box-shadow:
			0 18px 40px -18px rgba(20, 24, 50, 0.35),
			0 4px 12px -6px rgba(20, 24, 50, 0.16);
	}
	:global(.dark) .player-panel {
		background: rgba(33, 34, 46, 0.92);
		border-color: rgba(255, 255, 255, 0.1);
		box-shadow:
			0 24px 52px -22px rgba(0, 0, 0, 0.8),
			0 8px 20px -10px rgba(0, 0, 0, 0.5);
	}
	.player-panel::before {
		content: "";
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		/* 必须继承圆角，否则渐变层会在四角露出直角 */
		border-radius: inherit;
		background: radial-gradient(
			126% 96% at 2% -12%,
			color-mix(in oklch, var(--primary) 15%, transparent),
			transparent 58%
		);
	}

	/* 次级图标按钮 */
	.player-icon-btn {
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border: 0;
		border-radius: 11px;
		background: transparent;
		color: rgba(0, 0, 0, 0.5);
		cursor: pointer;
		transition:
			background 0.17s cubic-bezier(0.4, 0, 0.2, 1),
			color 0.17s cubic-bezier(0.4, 0, 0.2, 1),
			transform 0.12s cubic-bezier(0.4, 0, 0.2, 1);
	}
	:global(.dark) .player-icon-btn {
		color: rgba(255, 255, 255, 0.6);
	}
	.player-icon-btn:hover {
		background: var(--btn-plain-bg-hover);
		color: var(--primary);
	}
	.player-icon-btn:active {
		transform: scale(0.93);
	}
	.player-icon-btn.is-active {
		color: var(--primary);
		background: color-mix(in oklch, var(--primary) 12%, transparent);
	}
	.player-icon-btn.is-active:hover {
		background: color-mix(in oklch, var(--primary) 17%, transparent);
	}
	.player-icon-btn :global(svg) {
		width: 19px;
		height: 19px;
		display: block;
	}
	.player-icon-btn--sm {
		width: 27px;
		height: 27px;
		border-radius: 8px;
	}
	.player-icon-btn--sm :global(svg) {
		width: 15px;
		height: 15px;
	}

	/* 主播放按钮 */
	.play-btn {
		width: 46px;
		height: 46px;
		flex: none;
		display: grid;
		place-items: center;
		border: 0;
		border-radius: 50%;
		color: #fff;
		cursor: pointer;
		background: linear-gradient(
			157deg,
			color-mix(in oklch, var(--primary) 84%, #fff 16%),
			color-mix(in oklch, var(--primary) 88%, #000 12%)
		);
		box-shadow:
			0 10px 22px -9px color-mix(in oklch, var(--primary) 70%, transparent),
			inset 0 1px 0 rgba(255, 255, 255, 0.28);
		transition:
			transform 0.18s cubic-bezier(0.4, 0, 0.2, 1),
			box-shadow 0.22s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.play-btn:hover {
		transform: scale(1.055);
	}
	.play-btn:active {
		transform: scale(0.96);
	}
	.play-btn :global(svg) {
		width: 22px;
		height: 22px;
		display: block;
	}

	/* 进度条 / 音量条 */
	.player-progress,
	.player-volume {
		-webkit-appearance: none;
		appearance: none;
		display: block;
		margin: 0;
		background: transparent;
		cursor: pointer;
		--track-color: rgba(12, 14, 34, 0.1);
		--fill-color: var(--primary);
	}
	:global(.dark) .player-progress,
	:global(.dark) .player-volume {
		--track-color: rgba(255, 255, 255, 0.13);
	}

	.player-progress {
		width: 100%;
		height: 18px;
		--h: 4px;
		--t: 12px;
	}
	.player-progress::-webkit-slider-runnable-track {
		height: var(--h);
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			var(--fill-color) 0 var(--p, 0%),
			var(--track-color) var(--p, 0%) 100%
		);
	}
	.player-progress::-moz-range-track {
		height: var(--h);
		border-radius: 999px;
		background: var(--track-color);
	}
	.player-progress::-moz-range-progress {
		height: var(--h);
		border-radius: 999px;
		background: var(--fill-color);
	}
	.player-progress::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: var(--t);
		height: var(--t);
		border: 0;
		border-radius: 50%;
		background: #fff;
		margin-top: calc((var(--h) - var(--t)) / 2);
		box-shadow:
			0 1px 4px rgba(0, 0, 0, 0.45),
			0 0 0 3px color-mix(in oklch, var(--primary) 26%, transparent);
		opacity: 0;
		transform: scale(0.55);
		transition:
			opacity 0.18s cubic-bezier(0.4, 0, 0.2, 1),
			transform 0.18s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.player-progress::-moz-range-thumb {
		width: var(--t);
		height: var(--t);
		border: 0;
		border-radius: 50%;
		background: #fff;
		opacity: 0;
		transition: opacity 0.18s;
	}
	.player-progress-wrap:hover .player-progress::-webkit-slider-thumb,
	.player-progress:focus-visible::-webkit-slider-thumb {
		opacity: 1;
		transform: scale(1);
	}
	.player-progress-wrap:hover .player-progress::-moz-range-thumb,
	.player-progress:focus-visible::-moz-range-thumb {
		opacity: 1;
	}

	.player-volume {
		width: 86px;
		height: 14px;
		--h: 3px;
		--t: 9px;
		--fill-color: rgba(12, 14, 34, 0.38);
	}
	:global(.dark) .player-volume {
		--fill-color: rgba(255, 255, 255, 0.42);
	}
	.player-volume::-webkit-slider-runnable-track {
		height: var(--h);
		border-radius: 999px;
		background: linear-gradient(
			90deg,
			var(--fill-color) 0 var(--p, 0%),
			var(--track-color) var(--p, 0%) 100%
		);
	}
	.player-volume::-moz-range-track {
		height: var(--h);
		border-radius: 999px;
		background: var(--track-color);
	}
	.player-volume::-moz-range-progress {
		height: var(--h);
		border-radius: 999px;
		background: var(--fill-color);
	}
	.player-volume::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: var(--t);
		height: var(--t);
		border: 0;
		border-radius: 50%;
		background: #fff;
		margin-top: calc((var(--h) - var(--t)) / 2);
		box-shadow:
			0 1px 3px rgba(20, 25, 50, 0.35),
			0 0 0 0.5px rgba(20, 25, 50, 0.08);
		opacity: 0.75;
		transform: scale(0.85);
		transition:
			opacity 0.18s,
			transform 0.18s;
	}
	:global(.dark) .player-volume::-webkit-slider-thumb {
		background: rgba(255, 255, 255, 0.7);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
	}
	.player-volume::-moz-range-thumb {
		width: var(--t);
		height: var(--t);
		border: 0;
		border-radius: 50%;
		background: #fff;
		opacity: 0.85;
	}
	.player-volume:hover::-webkit-slider-thumb,
	.player-volume:focus-visible::-webkit-slider-thumb {
		opacity: 1;
		transform: scale(1);
	}
	.player-progress:focus-visible,
	.player-volume:focus-visible {
		outline: 2px solid color-mix(in oklch, var(--primary) 55%, transparent);
		outline-offset: 3px;
		border-radius: 999px;
	}

	/* 分隔线 */
	.player-divider {
		height: 1px;
		margin: 12px 0 8px;
		background: linear-gradient(
			90deg,
			transparent,
			var(--line-divider) 8%,
			var(--line-divider) 92%,
			transparent
		);
	}

	/* 均衡器 */
	.eq-bars {
		display: flex;
		align-items: flex-end;
		gap: 2.5px;
		height: 14px;
		flex: none;
	}
	.eq-bars i {
		width: 3px;
		height: 14px;
		border-radius: 2px;
		background: var(--primary);
		transform-origin: bottom;
	}
	.eq-bars i:nth-child(1) {
		transform: scaleY(0.34);
	}
	.eq-bars i:nth-child(2) {
		transform: scaleY(0.64);
	}
	.eq-bars i:nth-child(3) {
		transform: scaleY(0.46);
	}
	.eq-bars.is-on i {
		animation: eq-pulse 1.05s cubic-bezier(0.4, 0, 0.2, 1) infinite;
	}
	.eq-bars.is-on i:nth-child(2) {
		animation-delay: -0.35s;
	}
	.eq-bars.is-on i:nth-child(3) {
		animation-delay: -0.7s;
	}
	@keyframes eq-pulse {
		0%,
		100% {
			transform: scaleY(0.24);
		}
		50% {
			transform: scaleY(1);
		}
	}

	.mini-eq {
		display: inline-flex;
		align-items: flex-end;
		gap: 1.5px;
		height: 10px;
	}
	.mini-eq i {
		width: 2px;
		height: 10px;
		border-radius: 1px;
		background: var(--primary);
		transform-origin: bottom;
	}
	.mini-eq i:nth-child(1) {
		transform: scaleY(0.42);
	}
	.mini-eq i:nth-child(2) {
		transform: scaleY(0.78);
	}
	.mini-eq i:nth-child(3) {
		transform: scaleY(0.56);
	}
	.mini-eq.is-on i {
		animation: eq-pulse 1.05s cubic-bezier(0.4, 0, 0.2, 1) infinite;
	}
	.mini-eq.is-on i:nth-child(2) {
		animation-delay: -0.35s;
	}
	.mini-eq.is-on i:nth-child(3) {
		animation-delay: -0.7s;
	}

	/* 列表行 */
	.track-row {
		width: 100%;
		height: 30px;
		display: grid;
		grid-template-columns: 16px minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		padding: 0 9px;
		border: 0;
		border-radius: 9px;
		background: transparent;
		text-align: left;
		cursor: pointer;
		transition: background 0.16s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.track-row:hover {
		background: var(--btn-plain-bg-hover);
	}
	.track-row.is-active {
		background: color-mix(in oklch, var(--primary) 12%, transparent);
	}
	:global(html.dark) .track-row.is-active {
		background: color-mix(in oklch, var(--primary) 16%, transparent);
	}
	.track-title-active {
		color: var(--primary);
		font-weight: 550;
	}
	.track-artist-active {
		color: var(--primary);
		opacity: 0.7;
	}

	.player-scroll {
		scrollbar-width: thin;
		scrollbar-color: rgba(156, 163, 175, 0.5) transparent;
	}
	.player-scroll::-webkit-scrollbar {
		width: 4px;
	}
	.player-scroll::-webkit-scrollbar-track {
		background: transparent;
	}
	.player-scroll::-webkit-scrollbar-thumb {
		background: rgba(156, 163, 175, 0.5);
		border-radius: 4px;
	}

	/* 悬浮入口 */
	.launcher {
		position: relative;
		width: 48px;
		height: 48px;
		flex: none;
		display: grid;
		place-items: center;
		border-radius: 50%;
		overflow: hidden;
		cursor: pointer;
		border: 2px solid color-mix(in oklch, var(--primary) 65%, transparent);
		background: var(--float-panel-bg);
		box-shadow: 0 14px 32px -14px rgba(0, 0, 0, 0.55);
		transition:
			transform 0.2s cubic-bezier(0.4, 0, 0.2, 1),
			border-color 0.2s;
	}
	.launcher:hover {
		transform: scale(1.05);
		border-color: var(--primary);
	}
	.launcher:active {
		transform: scale(0.96);
	}
	.launcher-icon {
		color: #fff;
		filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.55));
	}
	.launcher-spin {
		animation: launcher-rotate 16s linear infinite;
	}
	@keyframes launcher-rotate {
		to {
			transform: rotate(360deg);
		}
	}

	.launcher-badge {
		position: absolute;
		right: -1px;
		bottom: -1px;
		z-index: 2;
		width: 16px;
		height: 16px;
		display: none;
		align-items: flex-end;
		justify-content: center;
		gap: 1px;
		padding-bottom: 4px;
		border-radius: 50%;
		background: var(--primary);
		border: 2px solid var(--page-bg);
	}
	.launcher-badge.is-on {
		display: flex;
	}
	.launcher-badge i {
		width: 1.5px;
		height: 6px;
		border-radius: 1px;
		background: #fff;
		transform-origin: bottom;
		animation: eq-pulse 1.05s cubic-bezier(0.4, 0, 0.2, 1) infinite;
	}
	.launcher-badge i:nth-child(2) {
		animation-delay: -0.35s;
	}
	.launcher-badge i:nth-child(3) {
		animation-delay: -0.7s;
	}

	@media (prefers-reduced-motion: reduce) {
		.eq-bars.is-on i,
		.mini-eq.is-on i,
		.launcher-badge i,
		.launcher-spin {
			animation: none;
		}
	}
</style>
