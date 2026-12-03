<!--
  Introduction video at the bottom of the Digitals page. Plays muted and only
  while on screen (see #lib/video.js), with a Sound on/off button under it.
  Without a video it shows a grey 16:9 placeholder.
-->

<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { t } from '#lib/texts.js';
	import { reveal } from '#lib/reveal.js';
	import { autoplay } from '#lib/video.js';

	let { video } = $props();

	let element = $state();
	let muted = $state(true);
	let paused = $state(true);

	// The sound button needs JavaScript, so it only shows once it can work
	let mounted = $state(false);
	onMount(() => (mounted = true));

	// Set muted on the element in the click handler itself, or Safari blocks the sound
	function toggleSound() {
		muted = !muted;
		element.muted = muted;
		if (element.paused) element.play().catch(() => {});
	}
</script>

<section>
	<h2 class="label">{t(page.data.texts, 'digitals.intro_video')}</h2>

	<div class="player" use:reveal>
		<div class="media">
			{#if video}
				<video
					bind:this={element}
					bind:paused
					src={video}
					controls
					muted
					loop
					playsinline
					preload="none"
					use:autoplay
				></video>
			{/if}
		</div>

		{#if video && mounted}
			<button class="label" type="button" onclick={toggleSound}>
				{t(page.data.texts, paused ? 'video.play' : muted ? 'video.sound_on' : 'video.sound_off')}
			</button>
		{/if}
	</div>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-lg);
		margin-bottom: var(--space-2xl);
		padding-inline: var(--page-gutter);
	}

	.label {
		font-size: 0.875rem;
		line-height: 1.6;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	h2 {
		font-weight: 400;
	}

	/* Button sits under the video on the right */
	.player {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: var(--space-sm);
		width: 100%;
	}

	.media {
		position: relative;
		width: 100%;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--color-surface);
	}

	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	@media (max-width: 1024px) {
		section {
			max-width: 900px;
			margin-inline: auto;
		}
	}
</style>
