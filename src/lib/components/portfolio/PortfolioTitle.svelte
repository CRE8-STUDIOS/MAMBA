<!--
  MAMBA / PORTFOLIO title at the top of the Portfolio wall. It slides down
  into place with the wall (phase 1) and hides while the magazine is open
  (`hidden`, used in the next step).
-->

<script>
	let { phase = 0, hidden = false } = $props();
</script>

<h1 class="title" class:on={phase >= 1 && !hidden}>
	<span class="mamba">MAMBA</span>
	<span class="portfolio">PORTFOLIO</span>
</h1>

<style>
	.title {
		position: absolute;
		top: 28px;
		left: 0;
		right: 0;
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		font-weight: 400;
		text-transform: none;
		opacity: 0;
		transform: translateY(-12px);
		transition:
			opacity 0.8s,
			transform 0.8s;
		pointer-events: none;
	}

	.title.on {
		opacity: 1;
		transform: translateY(0);
	}

	.mamba {
		font-family: var(--font-unbounded);
		font-weight: 800;
		font-size: 28px;
		letter-spacing: 2px;
		line-height: 1;
		color: #111;
	}

	.portfolio {
		font-family: var(--font-wet-paint);
		font-size: 36px;
		line-height: 1.1;
		color: #8b1712;
	}

	/* Phones: smaller and closer to the top */
	@media (max-width: 599px) {
		.title {
			top: 20px;
		}

		.mamba {
			font-size: 20px;
		}

		.portfolio {
			font-size: 26px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.title {
			transition: none;
		}
	}
</style>
