<!--
  Introduction video at the bottom of the Digitals page. Plays muted and only
  while on screen, with a Sound on/off button under it. Without a video it
  shows a grey 16:9 placeholder.
-->

<script>
	import { reveal } from '#lib/reveal.js';

	let { video } = $props();

	let element = $state();
	let muted = $state(true);

	// Play while at least a quarter is visible, pause otherwise, so it doesn't
	// use data or battery when nobody is looking. Reduced motion: no autoplay.
	$effect(() => {
		if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const observer = new IntersectionObserver(
			([entry]) => (entry.isIntersecting ? element.play().catch(() => {}) : element.pause()),
			{ threshold: 0.25 }
		);
		observer.observe(element);
		return () => observer.disconnect();
	});

	// Set muted on the element in the click handler itself, or Safari blocks the sound
	function toggleSound() {
		muted = !muted;
		element.muted = muted;
		if (element.paused) element.play().catch(() => {});
	}
</script>

<section>
	<h2 class="label">Introduction video</h2>

	<div class="player" use:reveal>
		<div class="media">
			{#if video}
				<video bind:this={element} src={video} muted loop playsinline preload="metadata"></video>
			{/if}
		</div>

		{#if video}
			<button class="label" type="button" onclick={toggleSound}>
				{muted ? 'Sound on' : 'Sound off'}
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
