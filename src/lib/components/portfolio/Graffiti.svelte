<!--
  The MAMBA / PORT / FOLIO graffiti behind the magazine. Each letter stroke
  sprays itself on in turn (phase 2), then the drips run down and paint drops
  appear at their ends (phase 4). On wide screens it sits centred behind the
  magazine; on narrow screens it is centred too and wider than the screen,
  so it shows around the magazine.
  The words are tilted a little and the strokes wobble, so it looks hand
  sprayed instead of neat. `dim` fades it back while the magazine is open.
  Every letter stroke plays its own short spray hiss (#lib/sound.js).
-->

<script>
	import { spray } from '#lib/sound.js';

	let { phase = 0, dim = false } = $props();

	const RED = '#8B1712';
	const BLUE = '#7ED3D6';
	const YELLOW = '#FFF05A';

	// One entry per word. tilt: degrees around center [x, y]. letters: [width,
	// path, seconds] in drawing order. drips: [x, y, length, width, seconds]
	// from a point on the letters (before tilting), each ends in a paint drop.
	// edge: how rough the spray edge is, wobble: how much the strokes bend.
	const WORDS = [
		{
			color: RED,
			tilt: -3,
			center: [530, 360],
			edge: 22,
			wobble: 14,
			letters: [
				[
					32,
					'M160 450 C 165 390 170 330 176 268 C 198 312 220 358 240 400 C 260 352 280 304 300 258 C 304 322 307 386 310 452',
					0.4
				],
				[
					32,
					'M340 456 C 360 392 380 328 400 264 C 418 328 436 392 455 456 M362 384 C 388 382 414 381 440 379',
					0.35
				],
				[
					32,
					'M490 452 C 493 390 496 328 500 264 C 520 306 540 348 560 390 C 582 344 604 300 626 254 C 628 320 630 386 632 452',
					0.4
				],
				[
					32,
					'M670 456 C 671 392 671 326 672 262 C 762 240 772 330 690 352 C 792 350 802 452 672 450',
					0.35
				],
				[
					32,
					'M790 456 C 806 392 823 328 840 264 C 858 330 876 395 895 460 M806 392 C 830 390 854 389 878 388',
					0.35
				],
				[16, 'M572 222 C 650 196 730 200 752 236', 0.25]
			],
			drips: [
				[160, 452, 76, 11, 1.0],
				[310, 452, 46, 9, 0.8],
				[455, 456, 84, 11, 1.3],
				[632, 452, 60, 9, 1.0],
				[895, 460, 60, 11, 1.1]
			]
		},
		{
			color: BLUE,
			tilt: 5,
			center: [480, 180],
			edge: 26,
			wobble: 18,
			letters: [
				[24, 'M232 300 C 228 230 230 160 232 96 C 330 72 352 190 238 202', 0.35],
				[24, 'M420 122 C 360 120 344 250 404 262 C 470 274 496 140 420 122', 0.3],
				[
					24,
					'M522 282 C 524 224 526 166 528 110 C 612 94 622 190 536 202 C 566 232 596 262 626 292',
					0.35
				],
				[24, 'M560 84 C 650 64 740 52 812 40 M690 56 C 693 136 696 216 700 300', 0.3]
			],
			// Extra drips so PORT runs more than the other words
			drips: [
				[700, 300, 62, 9, 1.2],
				[232, 300, 40, 11, 0.7],
				[404, 262, 76, 10, 1.1],
				[380, 258, 38, 7, 0.8],
				[523, 282, 90, 12, 1.4],
				[626, 292, 52, 9, 1.0],
				[300, 98, 38, 6, 0.6],
				[760, 48, 44, 8, 0.9]
			]
		},
		{
			color: YELLOW,
			tilt: -8,
			center: [640, 490],
			edge: 18,
			wobble: 16,
			letters: [
				[
					28,
					'M330 602 C 335 534 340 464 345 396 C 388 386 430 383 472 380 M342 490 C 376 487 408 485 440 482',
					0.3
				],
				[28, 'M545 402 C 480 400 470 560 540 576 C 612 586 626 410 545 402', 0.3],
				[28, 'M660 396 C 661 454 661 512 662 570 C 694 560 726 550 760 540', 0.25],
				[28, 'M785 396 C 786 452 788 508 790 566', 0.15],
				[28, 'M882 402 C 820 400 814 560 874 572 C 942 580 952 406 882 402', 0.3]
			],
			drips: [
				[330, 602, 46, 9, 0.9],
				[662, 570, 48, 11, 1.0]
			]
		}
	];

	// Where a point ends up after its word is tilted, so drips start on the
	// tilted letters but still run straight down
	function tilted([x, y], [cx, cy], degrees) {
		const a = (degrees * Math.PI) / 180;
		const dx = x - cx;
		const dy = y - cy;
		return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
	}

	// Letters: each takes 80% of its time and the next starts after 72%, so
	// they overlap a little like a real spray hand moving on (across all words).
	// Drips: each starts 80ms after the last, also counted across all words.
	let start = 0;
	let dripIndex = 0;
	const words = WORDS.map((word, w) => ({
		...word,
		filter: `paint${w + 1}`,
		letters: word.letters.map(([width, d, seconds]) => {
			const stroke = { color: word.color, width, d, duration: seconds * 0.8, delay: start };
			start += seconds * 0.72;
			return stroke;
		}),
		drips: word.drips.map(([x, y, length, width, seconds]) => {
			const [sx, sy] = tilted([x, y], word.center, word.tilt);
			return {
				color: word.color,
				width,
				d: `M${sx} ${sy} L${sx + 1} ${sy + length}`,
				duration: seconds,
				delay: dripIndex++ * 0.08,
				// Drop slightly past the end, a bit wider than the drip
				drop: [sx + 1, sy + length + 2, Math.round(width * 0.8)]
			};
		})
	}));

	const lettersOn = $derived(phase >= 2);
	const dripsOn = $derived(phase >= 4);

	// When the letters start, schedule one quiet hiss per stroke, at the same
	// moment and for as long as that stroke is sprayed
	$effect(() => {
		if (!lettersOn) return;
		for (const word of words) {
			for (const letter of word.letters) spray(letter.duration, 0.05, letter.delay);
		}
	});
</script>

<!-- Draws one stroke: pathLength 1 makes the dash run from hidden to 0 (drawn).
     Hidden is 1.02, not 1, so no round line end peeks out as a dot. -->
{#snippet stroke({ color, width, d, duration, delay }, on)}
	<path
		pathLength="1"
		stroke={color}
		stroke-width={width}
		{d}
		class="paint"
		style:stroke-dashoffset={on ? 0 : 1.02}
		style:transition-duration="{duration}s"
		style:transition-delay="{delay}s"
	/>
{/snippet}

<div class="graffiti" class:dim aria-hidden="true">
	<svg viewBox="0 0 1000 680" width="100%" height="100%">
		<!-- Spray filter per word. First a slow noise bends the strokes (wobble),
		     then a fine noise roughens the edge, and a soft faint copy under it
		     gives the overspray haze. -->
		{#each words as word, w (w)}
			<filter id={word.filter} x="-15%" y="-20%" width="130%" height="140%">
				<feTurbulence
					type="fractalNoise"
					baseFrequency="0.012"
					numOctaves="2"
					seed={w + 11}
					result="slow"
				/>
				<feDisplacementMap
					in="SourceGraphic"
					in2="slow"
					scale={word.wobble}
					xChannelSelector="R"
					yChannelSelector="G"
					result="bent"
				/>
				<feTurbulence
					type="fractalNoise"
					baseFrequency="1.3"
					numOctaves="2"
					seed={w + 1}
					result="fine"
				/>
				<feDisplacementMap
					in="bent"
					in2="fine"
					scale={word.edge}
					xChannelSelector="R"
					yChannelSelector="G"
					result="rough"
				/>
				<feGaussianBlur in="rough" stdDeviation="7" result="haze" />
				<feComponentTransfer in="haze" result="faint">
					<feFuncA type="linear" slope="0.35" />
				</feComponentTransfer>
				<feMerge>
					<feMergeNode in="faint" />
					<feMergeNode in="rough" />
				</feMerge>
			</filter>
		{/each}

		<!-- MAMBA in red, then PORT in blue, then FOLIO in yellow -->
		{#each words as word, w (w)}
			<g filter="url(#{word.filter})" fill="none" stroke-linecap="round" stroke-linejoin="round">
				<g transform="rotate({word.tilt} {word.center[0]} {word.center[1]})">
					{#each word.letters as letter, i (i)}
						{@render stroke(letter, lettersOn)}
					{/each}
				</g>

				{#each word.drips as drip, i (i)}
					{@render stroke(drip, dripsOn)}
				{/each}

				<!-- The drops show 1.4s after the drips start, once they have run down -->
				<g class="drops" class:on={dripsOn}>
					{#each word.drips as { drop: [cx, cy, r] }, i (i)}
						<circle {cx} {cy} {r} fill={word.color} />
					{/each}
				</g>
			</g>
		{/each}
	</svg>
</div>

<style>
	/* Narrow screens: wider than the screen and centred, so the letters stick
	   out around the magazine in the middle. The stage crops the sides. */
	.graffiti {
		--w: 130vw;
		position: absolute;
		top: calc(50% - var(--w) * 0.34);
		left: calc(50% - var(--w) / 2);
		width: var(--w);
		aspect-ratio: 1000 / 680;
		transition: opacity 0.8s;
		/* Its own layer: once sprayed, the heavy paint filters are not drawn again
		   while the magazine moves over it */
		will-change: opacity;
	}

	/* Phones: bigger still, the cover takes most of the width there */
	@media (max-width: 599px) {
		.graffiti {
			--w: 190vw;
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

	/* Each stroke is one dash as long as the path, then a longer gap so a
	   hidden stroke sits fully in the gap. Moving the offset to 0 draws it. */
	.paint {
		stroke-dasharray: 1 2;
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
