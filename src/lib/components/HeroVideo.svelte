<!--
  Full-screen hero for the home page: video (or poster) filling the whole
  screen edge to edge, a dark overlay with an inner shadow and a sound toggle.
  With no video or poster it still renders as an empty frame.
-->

<script>
	import { onMount } from 'svelte';
	import { slowConnection } from '#lib/video.js';
	import { soundOn, setSoundOn } from '#lib/sound.js';
	import SoundIcon from '#lib/components/SoundIcon.svelte';

	let { src, poster } = $props();

	let video = $state();
	// Mirrors video.muted via volumechange; a video starts unmuted
	let muted = $state(false);
	let paused = $state(true);

	// The corner button needs JavaScript, so it only shows once it can work
	let mounted = $state(false);

	// Removes the "first interaction turns sound on" listeners (and on unmount)
	const unlock = new AbortController();

	onMount(() => {
		mounted = true;
		// Reduced motion, Data Saver or a very slow connection: no autoplay, the
		// poster stays with a play button instead (the video downloads nothing
		// until then: preload="none")
		const autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches && !slowConnection();
		if (video && autoplay) {
			// Sound turned off before (this button is the site's one sound
			// switch): play silently and leave it that way
			if (soundOn()) playWithSound();
			else {
				video.muted = true;
				video.play().catch(() => {});
			}
		}
		return () => unlock.abort();
	});

	// Browsers usually block autoplay with sound. Try it first; if it's blocked,
	// play muted and turn the sound on with the visitor's first click or keypress.
	async function playWithSound() {
		// Local copy: if the page is left while play() is pending, Svelte sets
		// `video` to null before the catch below runs.
		const el = video;
		el.muted = false;
		try {
			await el.play();
		} catch {
			if (unlock.signal.aborted) return; // component is already gone
			el.muted = true;
			el.play().catch(() => {});
			const unmute = () => {
				el.muted = false;
				unlock.abort();
			};
			addEventListener('click', unmute, { signal: unlock.signal });
			addEventListener('keydown', unmute, { signal: unlock.signal });
		}
	}

	// The corner button plays the video if it isn't playing yet (reduced motion),
	// otherwise it toggles the sound. That choice counts for the whole site
	// (the Portfolio sounds follow it too) and is remembered for next time.
	function onButtonClick() {
		if (paused) {
			video.muted = !soundOn();
			video.play();
			return;
		}
		video.muted = !video.muted;
		setSoundOn(!video.muted);
		unlock.abort(); // the visitor chose: no more turning sound on by itself
	}
</script>

<section class="hero">
	<div class="frame">
		{#if src}
			<!-- No captions: the home video is music and images, nobody speaks -->
			<!-- svelte-ignore a11y_media_has_caption -->
			<video
				bind:this={video}
				bind:paused
				onvolumechange={() => (muted = video.muted)}
				{src}
				{poster}
				controls={!mounted}
				loop
				playsinline
				preload="none"
			></video>
		{:else if poster}
			<img src={poster} alt="" />
		{/if}

		<div class="overlay"></div>
	</div>

	{#if src && mounted}
		<button
			class="sound"
			type="button"
			aria-label={paused ? 'Play video' : muted ? 'Turn sound on' : 'Turn sound off'}
			onclick={onButtonClick}
		>
			<SoundIcon {muted} {paused} />
		</button>
	{/if}
</section>

<style>
	/* Edge to edge: no padding or rounded corners, so no white shows around it */
	.hero {
		position: relative;
		height: 100svh;
	}

	.frame {
		position: relative;
		height: 100%;
		overflow: hidden;
	}

	video,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Dark tint + inner shadow from the Figma frame. The shadow sits on the
	   overlay because an inset shadow on .frame would be hidden behind the video. */
	.overlay {
		position: absolute;
		inset: 0;
		background-color: rgb(0 0 0 / 0.3);
		box-shadow: inset 0 4px 4px rgb(0 0 0 / 0.25);
	}

	/* 44px keeps it an easy tap target; it sits 24px from the screen edges */
	.sound {
		position: absolute;
		right: var(--space-md);
		bottom: var(--space-md);
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		color: var(--color-white);
	}
</style>
