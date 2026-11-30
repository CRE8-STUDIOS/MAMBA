<!--
  The four digitals photos, 2x2 edge to edge (one column on phones).
  Empty tiles show a grey placeholder until a photo is added.
-->

<script>
	import { reveal } from '#lib/reveal.js';

	let { photos } = $props();
</script>

<section aria-label="Digitals">
	{#each photos as { src, alt }, index (index)}
		<!-- The right-hand photo comes in a little later than the left -->
		<div class="photo" use:reveal={(index % 2) * 120}>
			{#if src}
				<img {src} alt={alt || 'Digital'} loading="lazy" />
			{/if}
		</div>
	{/each}
</section>

<style>
	section {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-lg);
		margin-block: var(--space-2xl);
	}

	.photo {
		position: relative;
		aspect-ratio: 2 / 3;
		overflow: hidden;
		background: var(--color-surface);
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	@media (min-width: 1025px) {
		.photo {
			aspect-ratio: 3 / 4;
		}
	}

	@media (max-width: 600px) {
		section {
			grid-template-columns: 1fr;
			gap: var(--space-sm);
			padding-inline: var(--page-gutter);
		}
	}
</style>
