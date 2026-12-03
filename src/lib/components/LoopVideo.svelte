<!--
  A silent, looping video on a project page (the top video and video blocks).
  It plays like a moving photo only while it's on screen (see autoplay() in
  #lib/video.js). With `sound` it gets a sound on/off button in the corner:
  it still starts silent (browsers block autoplay with sound), and turning
  the sound on here turns it off on any other video, so only one plays at a
  time. Without JavaScript the video has its normal controls instead.
-->

<script>
	import { onMount } from 'svelte';
	import { autoplay } from '#lib/video.js';
	import SoundIcon from '#lib/components/SoundIcon.svelte';

	// src, poster, label (for screen readers), sound: show the sound button
	let { src, poster = undefined, label = undefined, sound = false } = $props();

	let video = $state();
	let muted = $state(true);
	let mounted = $state(false);

	onMount(() => {
		mounted = true;
		// Another video turned its sound on: this one goes quiet
		const quiet = (event) => {
			if (event.detail !== video) video.muted = true;
		};
		window.addEventListener('mamba-video-sound', quiet);
		return () => window.removeEventListener('mamba-video-sound', quiet);
	});

	function toggleSound() {
		video.muted = !video.muted;
		if (!video.muted) {
			window.dispatchEvent(new CustomEvent('mamba-video-sound', { detail: video }));
			// Paused (slow connection, reduced motion): sound on means play it
			if (video.paused) video.play().catch(() => {});
		}
	}
</script>

<div class="wrap">
	<video
		bind:this={video}
		{src}
		{poster}
		aria-label={label || undefined}
		controls
		muted
		loop
		playsinline
		preload="none"
		onvolumechange={() => (muted = video.muted)}
		use:autoplay
	></video>

	{#if sound && mounted}
		<button
			class="sound"
			type="button"
			aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
			aria-pressed={!muted}
			onclick={toggleSound}
		>
			<SoundIcon {muted} />
		</button>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
		width: 100%;
		height: 100%;
	}

	video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Same icon as the sound button on the home video: white with a thin dark
	   outline, so it shows on light and dark videos. 44px: an easy tap target. */
	.sound {
		position: absolute;
		right: var(--space-sm);
		bottom: var(--space-sm);
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		color: var(--color-white);
		filter: drop-shadow(0 0 1px var(--color-black)) drop-shadow(0 0 1px var(--color-black));
		transition: scale var(--duration) var(--ease-out);
	}

	.sound:hover {
		scale: 1.1;
	}

	.sound:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: reduce) {
		.sound {
			transition: none;
		}

		.sound:hover {
			scale: none;
		}
	}
</style>
