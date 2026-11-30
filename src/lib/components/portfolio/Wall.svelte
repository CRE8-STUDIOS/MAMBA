<!--
  Concrete wall behind the Portfolio magazine: grey base, big soft stains,
  faded old tags, a fine grain, a thin metal strip and a dark vignette.
  It fades in and settles from a slight zoom once `phase` reaches 1.
  `dim` darkens it while the magazine is open (used in the next step).
-->

<script>
	let { phase = 0, dim = false } = $props();
</script>

<div class="wall" class:shown={phase >= 1} class:dim aria-hidden="true">
	<svg width="100%" height="100%">
		<!-- Fine grain over the whole wall -->
		<filter id="wall-grain">
			<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" />
			<feColorMatrix
				type="matrix"
				values="0 0 0 0 0.35  0 0 0 0 0.35  0 0 0 0 0.34  0 0 0 0.34 0"
			/>
		</filter>
		<!-- Large soft stains: very low frequency noise, faintly darker -->
		<filter id="wall-stain">
			<feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="7" />
			<feColorMatrix
				type="matrix"
				values="0 0 0 0 0.3  0 0 0 0 0.3  0 0 0 0 0.29  0 0 0 0.24 -0.04"
			/>
		</filter>
		<!-- Blur that makes the old tags look washed out -->
		<filter id="wall-old">
			<feGaussianBlur stdDeviation="1.6" />
		</filter>

		<rect width="100%" height="100%" filter="url(#wall-stain)" />

		<!-- Faded old tags left on the wall -->
		<g filter="url(#wall-old)" fill="none" stroke-linecap="round" stroke-linejoin="round">
			<polyline points="40,120 70,60 95,130 120,70 150,140 175,80" stroke="rgba(255,255,255,.45)" stroke-width="9" />
			<polyline points="60,170 220,150" stroke="rgba(255,255,255,.4)" stroke-width="6" />
			<polyline points="20,620 60,560 90,640 130,570 170,650 200,590 260,600" stroke="rgba(0,0,0,.09)" stroke-width="12" />
			<polyline points="1180,90 1230,40 1260,120 1300,50 1340,130" stroke="rgba(0,0,0,.08)" stroke-width="10" />
			<polyline points="1100,760 1180,700 1220,790 1300,720 1380,800" stroke="rgba(255,255,255,.4)" stroke-width="8" />
			<polyline points="300,830 340,780 380,840 430,790" stroke="rgba(180,30,40,.12)" stroke-width="10" />
		</g>

		<rect width="100%" height="100%" filter="url(#wall-grain)" />
	</svg>

	<div class="strip"></div>
	<div class="vignette"></div>
</div>

<style>
	/* Starts invisible and 6% too big, then fades in and settles */
	.wall {
		position: absolute;
		inset: 0;
		background: #c8c7c3;
		opacity: 0;
		transform: scale(1.06);
		transition:
			opacity 1s,
			transform 1.6s cubic-bezier(0.2, 0.8, 0.2, 1),
			filter 0.8s;
	}

	.wall.shown {
		opacity: 1;
		transform: scale(1);
	}

	.wall.dim {
		filter: brightness(0.55);
	}

	svg {
		position: absolute;
		inset: 0;
	}

	/* Thin metal strip two thirds down, with a light edge under it */
	.strip {
		position: absolute;
		top: 66%;
		left: 0;
		right: 0;
		height: 2px;
		background: rgb(0 0 0 / 0.12);
		box-shadow: 0 1px 0 rgb(255 255 255 / 0.35);
	}

	/* Darker corners */
	.vignette {
		position: absolute;
		inset: 0;
		background: radial-gradient(ellipse at center, rgb(0 0 0 / 0) 55%, rgb(0 0 0 / 0.25) 100%);
	}

	@media (prefers-reduced-motion: reduce) {
		.wall {
			transition: none;
		}
	}
</style>
