<!--
  Spray painted star in the top right corner of the Portfolio wall. Multiply
  blend makes it look painted onto the concrete. It pops in with a small
  bounce together with the drips (phase 4). The image comes from the
  Supabase magazine bucket; if it isn't there it simply stays hidden.
-->

<script>
	let { src, phase = 0 } = $props();

	let failed = $state(false);
</script>

{#if src && !failed}
	<img class="star" class:on={phase >= 4} {src} alt="" aria-hidden="true" onerror={() => (failed = true)} />
{/if}

<style>
	/* Narrow screens: 30% of the width, tucked into the corner */
	.star {
		position: absolute;
		top: 0;
		right: -6px;
		width: 30vw;
		mix-blend-mode: multiply;
		pointer-events: none;
		opacity: 0;
		transform: rotate(8deg) scale(0.3);
		transition:
			opacity 0.25s,
			transform 0.4s cubic-bezier(0.2, 1.6, 0.4, 1);
	}

	/* Wide screens: smaller and a bit in from the corner */
	@media (min-width: 900px) and (min-aspect-ratio: 1 / 1) {
		.star {
			top: 4svh;
			right: 4vw;
			width: min(260px, 18vw);
		}
	}

	.star.on {
		opacity: 1;
		transform: rotate(8deg) scale(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.star {
			transition: none;
		}
	}
</style>
