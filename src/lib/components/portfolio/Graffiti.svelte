<!--
  The MAMBA / PORT / FOLIO graffiti behind the magazine. Each letter stroke
  sprays itself on in turn (phase 2), then the drips run down and paint drops
  appear at their ends (phase 4). On wide screens it sits centred behind the
  magazine; on narrow screens it sits higher, above the cover.
  `dim` fades it back while the magazine is open (used in the next step).
-->

<script>
	let { phase = 0, dim = false } = $props();

	const RED = '#8B1712';
	const BLUE = '#7ED3D6';
	const YELLOW = '#FFF05A';

	// Letter strokes in drawing order: [color, width, path, seconds].
	// Every stroke has its own filter group (1 MAMBA, 2 PORT, 3 FOLIO).
	const LETTERS = [
		[1, RED, 32, 'M160 450 C 165 390 170 330 176 268 C 198 312 220 358 240 400 C 260 352 280 304 300 258 C 304 322 307 386 310 452', 0.4],
		[1, RED, 32, 'M340 456 C 360 392 380 328 400 264 C 418 328 436 392 455 456 M362 384 C 388 382 414 381 440 379', 0.35],
		[1, RED, 32, 'M490 452 C 493 390 496 328 500 264 C 520 306 540 348 560 390 C 582 344 604 300 626 254 C 628 320 630 386 632 452', 0.4],
		[1, RED, 32, 'M670 456 C 671 392 671 326 672 262 C 762 240 772 330 690 352 C 792 350 802 452 672 450', 0.35],
		[1, RED, 32, 'M790 456 C 806 392 823 328 840 264 C 858 330 876 395 895 460 M806 392 C 830 390 854 389 878 388', 0.35],
		[1, RED, 16, 'M572 222 C 650 196 730 200 752 236', 0.25],
		[2, BLUE, 24, 'M150 112 C 230 92 300 94 336 104 M232 300 C 228 230 230 160 232 96 C 330 72 352 190 238 202', 0.35],
		[2, BLUE, 24, 'M420 122 C 360 120 344 250 404 262 C 470 274 496 140 420 122', 0.3],
		[2, BLUE, 24, 'M522 282 C 524 224 526 166 528 110 C 612 94 622 190 536 202 C 566 232 596 262 626 292', 0.35],
		[2, BLUE, 24, 'M560 84 C 650 64 740 52 812 40 M690 56 C 693 136 696 216 700 300', 0.3],
		[3, YELLOW, 28, 'M330 602 C 335 534 340 464 345 396 C 388 386 430 383 472 380 M342 490 C 376 487 408 485 440 482', 0.3],
		[3, YELLOW, 28, 'M545 402 C 480 400 470 560 540 576 C 612 586 626 410 545 402', 0.3],
		[3, YELLOW, 28, 'M660 396 C 661 454 661 512 662 570 C 694 560 726 550 760 540', 0.25],
		[3, YELLOW, 28, 'M785 396 C 786 452 788 508 790 566', 0.15],
		[3, YELLOW, 28, 'M882 402 C 820 400 814 560 874 572 C 942 580 952 406 882 402', 0.3]
	];

	// Each stroke takes 80% of its time and the next one starts after 72%,
	// so they overlap a little like a real spray hand moving on.
	let start = 0;
	const strokes = LETTERS.map(([group, color, width, d, seconds]) => {
		const stroke = { group, color, width, d, duration: seconds * 0.8, delay: start };
		start += seconds * 0.72;
		return stroke;
	});

	// Drips under the letters: [color, width, path, seconds]; each starts 80ms after the last
	const drips = [
		[RED, 11, 'M160 452 L161 528', 1.0],
		[RED, 9, 'M310 452 L311 498', 0.8],
		[RED, 11, 'M455 456 L456 540', 1.3],
		[RED, 9, 'M632 452 L633 512', 1.0],
		[RED, 11, 'M895 460 L896 520', 1.1],
		[BLUE, 9, 'M700 300 L701 362', 1.2],
		[BLUE, 11, 'M232 300 L233 340', 0.7],
		[YELLOW, 9, 'M330 602 L331 648', 0.9],
		[YELLOW, 11, 'M662 570 L663 618', 1.0]
	].map(([color, width, d, seconds], i) => ({ color, width, d, duration: seconds, delay: i * 0.08 }));

	// Paint drops at the end of each drip: [x, y, radius, color]
	const drops = [
		[161, 530, 9, RED],
		[311, 500, 8, RED],
		[456, 542, 9, RED],
		[633, 514, 8, RED],
		[896, 522, 9, RED],
		[701, 364, 8, BLUE],
		[233, 342, 9, BLUE],
		[331, 650, 8, YELLOW],
		[663, 620, 9, YELLOW]
	];

	const lettersOn = $derived(phase >= 2);
	const dripsOn = $derived(phase >= 4);
</script>

<!-- Draws one stroke: pathLength 1 makes the dash run from 1 (hidden) to 0 (drawn) -->
{#snippet stroke({ color, width, d, duration, delay }, on)}
	<path
		pathLength="1"
		stroke={color}
		stroke-width={width}
		{d}
		class="paint"
		style:stroke-dashoffset={on ? 0 : 1}
		style:transition-duration="{duration}s"
		style:transition-delay="{delay}s"
	/>
{/snippet}

<div class="graffiti" class:dim aria-hidden="true">
	<svg viewBox="0 0 1000 680" width="100%" height="100%">
		<!-- Spray filters: noise pushes the stroke edge around (displacement),
		     and a soft faint copy under it gives the overspray haze -->
		{#each [[1, 18], [2, 10], [3, 10]] as [seed, scale] (seed)}
			<filter id="paint{seed}" x="-10%" y="-15%" width="120%" height="130%">
				<feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" {seed} result="n" />
				<feDisplacementMap in="SourceGraphic" in2="n" {scale} xChannelSelector="R" yChannelSelector="G" result="d" />
				<feGaussianBlur in="d" stdDeviation="5" result="h" />
				<feComponentTransfer in="h" result="m">
					<feFuncA type="linear" slope="0.25" />
				</feComponentTransfer>
				<feMerge>
					<feMergeNode in="m" />
					<feMergeNode in="d" />
				</feMerge>
			</filter>
		{/each}

		<!-- MAMBA in red, with its drips and drops (the drips use the same filter) -->
		<g filter="url(#paint1)" fill="none" stroke-linecap="round" stroke-linejoin="round">
			{#each strokes.filter((s) => s.group === 1) as s, i (i)}
				{@render stroke(s, lettersOn)}
			{/each}
			{#each drips as drip, i (i)}
				{@render stroke(drip, dripsOn)}
			{/each}
			<!-- The drops show 1.4s after the drips start, once they have run down -->
			<g class="drops" class:on={dripsOn}>
				{#each drops as [cx, cy, r, fill], i (i)}
					<circle {cx} {cy} {r} {fill} />
				{/each}
			</g>
		</g>

		<!-- PORT in blue -->
		<g filter="url(#paint2)" fill="none" stroke-linecap="round" stroke-linejoin="round">
			{#each strokes.filter((s) => s.group === 2) as s, i (i)}
				{@render stroke(s, lettersOn)}
			{/each}
		</g>

		<!-- FOLIO in yellow -->
		<g filter="url(#paint3)" fill="none" stroke-linecap="round" stroke-linejoin="round">
			{#each strokes.filter((s) => s.group === 3) as s, i (i)}
				{@render stroke(s, lettersOn)}
			{/each}
		</g>
	</svg>
</div>

<style>
	/* Narrow screens: full width, 68% as tall, high up above the cover */
	.graffiti {
		position: absolute;
		top: 110px;
		left: 0;
		width: 100%;
		aspect-ratio: 1000 / 680;
		transition: opacity 0.8s;
	}

	@media (max-width: 599px) {
		.graffiti {
			top: 74px;
		}
	}

	/* Wide screens (900px+ and landscape): at most 86% wide or 1200px,
	   centred and a little below the middle, behind the open magazine */
	@media (min-width: 900px) and (min-aspect-ratio: 1 / 1) {
		.graffiti {
			--w: min(86vw, 1200px);
			top: calc(50% - var(--w) * 0.34 + 6svh);
			left: calc(50% - var(--w) / 2);
			width: var(--w);
		}
	}

	.graffiti.dim {
		opacity: 0.3;
	}

	svg {
		overflow: visible;
	}

	/* Each stroke is one dash as long as the path; moving the offset to 0 draws it */
	.paint {
		stroke-dasharray: 1;
		transition-property: stroke-dashoffset;
		transition-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
	}

	.drops {
		opacity: 0;
		transition: opacity 0.3s 1.4s;
	}

	.drops.on {
		opacity: 1;
	}

	/* Reduced motion: no drawing, the finished graffiti shows at once */
	@media (prefers-reduced-motion: reduce) {
		.paint,
		.drops,
		.graffiti {
			transition: none !important;
		}
	}
</style>
