<!--
  The flip through magazine on the Portfolio page.
  Two layouts, picked by measuring the screen:
  spread (wider than tall and 900px or more): two pages side by side, each
  leaf has a front and a back page and turns around the spine;
  single (phones, iPad upright): one page at a time, as tall as the screen
  ratio so an open page fills the whole screen.
  Closed it shows only the cover (or the back cover at the end). It slides in
  when the intro reaches phase 5 and can be used from phase 6.
  `open` is bound by the page so the wall can dim behind it.
-->

<script>
	import { onDestroy } from 'svelte';
	import MagazinePage from './MagazinePage.svelte';

	let { issue, pages = [], phase = 0, open = $bindable(false) } = $props();

	// Speed and easing of a page turn, as in the design reference
	const SPEED = 1;
	const EASE = 'cubic-bezier(.65,.05,.25,1)';

	let root = $state();
	let w = $state(1440);
	let h = $state(900);

	// page: how many leaves are turned. turning: the leaf that is moving now
	// (drawn on top). closing/from: closing from page `from`, one leaf after another.
	let page = $state(0);
	let turning = $state(null);
	let closing = $state(false);
	let from = $state(0);
	// Which way the turning leaf goes, so it bends and shades the right way
	let direction = $state('forward');

	const spread = $derived(w >= 900 && w > h);

	// Spread needs an even number of pages so the back cover lands on the back
	// of the last leaf. If it is odd, an empty page goes in before the back cover.
	const sheets = $derived(
		spread && pages.length % 2 ? [...pages.slice(0, -1), null, pages.at(-1)] : pages
	);

	// Leaves: two pages each in spread (front, back), one page each in single
	const leaves = $derived(
		spread
			? Array.from({ length: Math.ceil(sheets.length / 2) }, (_, i) => ({
					front: sheets[i * 2],
					back: sheets[i * 2 + 1] ?? null
				}))
			: sheets.map((front) => ({ front, back: null }))
	);

	// Last page state: everything turned in spread, the back cover in single
	const last = $derived(spread ? leaves.length : leaves.length - 1);
	const isOpen = $derived(page > 0 && page < last);
	const arrived = $derived(phase >= 5);
	const usable = $derived(phase >= 6);

	// Tell the page (wall dimming, title hiding)
	$effect(() => {
		open = isOpen;
	});

	// Page height in page pixels: 700 in spread, the screen ratio in single
	const pageH = $derived(spread ? 700 : Math.max(700, Math.round((520 * h) / w)));
	const bookW = $derived(spread ? 1040 : 520);

	// Scale and offset of the whole magazine, following the reference:
	// open it fills the screen, closed it is a cover sized to fit.
	const fit = $derived.by(() => {
		if (spread) {
			if (isOpen) return { s: Math.min((w - 32) / 1040, (h - 32) / 700), tx: 0, ty: 0 };
			// Cover up to 78% of the screen height (and 45% of the width),
			// sitting just under the title
			const s = Math.min((h * 0.78) / 700, (w * 0.45) / 520);
			// Only one half is visible when closed, so shift it to the middle
			return { s, tx: page === 0 ? -260 * s : 260 * s, ty: h * 0.05 };
		}
		if (isOpen) return { s: w / 520, tx: 0, ty: 0 };
		// Closed on narrow screens the cover sits in the middle of the screen,
		// leaving room for the title above and the button below
		const s = Math.min((h - 180) / pageH, (w * 0.74) / 520);
		return { s, tx: 0, ty: 0 };
	});

	// Before arriving it waits below the screen, a little rotated
	const bookTransform = $derived(
		`translate(${fit.tx}px, ${arrived ? fit.ty : fit.ty + h * 0.9}px) scale(${fit.s}) rotate(${arrived ? 0 : -9}deg)`
	);

	// Measure the screen. Switching layout starts again at the cover, since
	// a page number means something different in the other layout.
	$effect(() => {
		const observer = new ResizeObserver(() => {
			const nw = root.clientWidth;
			const nh = root.clientHeight;
			const wasSpread = w >= 900 && w > h;
			const isSpread = nw >= 900 && nw > nh;
			w = nw;
			h = nh;
			if (wasSpread !== isSpread) {
				page = 0;
				turning = null;
			}
		});
		observer.observe(root);
		return () => observer.disconnect();
	});

	// Clears the turning and closing state once the animation is done
	let settleTimer;
	function settle(ms) {
		clearTimeout(settleTimer);
		settleTimer = setTimeout(() => {
			turning = null;
			closing = false;
		}, ms);
	}
	onDestroy(() => clearTimeout(settleTimer));

	// One page forward (1) or back (-1)
	function go(dir) {
		if (!usable) return;
		if (dir > 0 && page < last) {
			turning = page;
			page += 1;
			direction = 'forward';
		} else if (dir < 0 && page > 0) {
			page -= 1;
			turning = page;
			direction = 'back';
		} else return;
		closing = false;
		settle(SPEED * 1000);
	}

	// Flip every turned leaf back one after another and zoom out to the cover
	function closeAll() {
		if (page === 0) return;
		from = page;
		closing = true;
		turning = null;
		page = 0;
		settle(SPEED * 1000 + from * 120);
	}

	// Hover tilt: while closed, the cover leans toward the mouse and a glare
	// follows it, like holding a glossy magazine. Mouse only, not touch.
	let tilt = $state({ x: 0, y: 0, gx: 50, gy: 50, on: false });
	let coverArea = $state();
	const tiltable = $derived(usable && !isOpen && turning === null && !closing);

	function onPointerMove(event) {
		if (event.pointerType !== 'mouse' || !tiltable) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const rect = coverArea.getBoundingClientRect();
		const nx = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
		const ny = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
		tilt = { x: (0.5 - ny) * 14, y: (nx - 0.5) * 14, gx: nx * 100, gy: ny * 100, on: true };
	}

	function resetTilt() {
		tilt = { x: 0, y: 0, gx: 50, gy: 50, on: false };
	}

	// Opening or turning straightens the magazine again
	$effect(() => {
		if (!tiltable) resetTilt();
	});

	// The visible cover: right half when closed on the front, left half on the
	// back cover, the whole book in single layout. The tilt pivots on its centre.
	const coverLeft = $derived(spread ? (page === 0 ? 520 : 0) : 0);

	// Back from the first spread closes the magazine instead of a plain turn
	const back = () => (page === 1 ? closeAll() : go(-1));

	// A swipe also fires a click on the corner under the finger: ignore that click
	let swipedAt = 0;
	let touchX = 0;
	const unlessSwiped = (action) => () => {
		if (Date.now() - swipedAt > 400) action();
	};

	function onTouchStart(event) {
		touchX = event.touches[0].clientX;
	}

	// Swipe left for the next page, right to go back (40px or more)
	function onTouchEnd(event) {
		const dx = event.changedTouches[0].clientX - touchX;
		if (Math.abs(dx) < 40) return;
		swipedAt = Date.now();
		dx < 0 ? go(1) : back();
	}

	// Arrow keys turn pages and Escape closes, only while open. This component
	// only exists on the Portfolio page, so the listener goes with it.
	function onKeydown(event) {
		if (!isOpen) return;
		if (event.key === 'ArrowRight') go(1);
		else if (event.key === 'ArrowLeft') back();
		else if (event.key === 'Escape') closeAll();
		else return;
		event.preventDefault();
	}

	// LOOK INSIDE opens, READ AGAIN on the back cover closes back to the cover
	const onCta = () => (page === last ? closeAll() : go(1));

	// Turned leaves sit under each other in order, waiting ones on top in
	// reverse, and the turning leaf above all of them
	function zIndex(i) {
		if (turning === i) return 60;
		return i < page ? i + 1 : leaves.length - i + 10;
	}

	// While closing, the leaves turned last go first, 120ms apart
	const delay = (i) => (closing ? Math.max(0, (from - 1 - i) * 0.12) : 0);

	// How a leaf is moving right now: 'forward', 'back' or '' (still).
	// Closing turns every turned leaf back.
	function motion(i) {
		if (closing && i < from) return 'back';
		return turning === i ? direction : '';
	}
</script>

<svelte:window onkeydown={onKeydown} />

<!-- Shadow a turning page throws on the page under it. side: which page is
     underneath ('right' as the page lifts off it, 'left' as it lands on it).
     move: how the neighbouring leaf moves; turning back plays it in reverse. -->
{#snippet cast(side, move, wait)}
	<div
		class="cast cast-{side}"
		class:moving={move !== ''}
		class:reverse={move === 'back'}
		style:--cast-delay="{wait}s"
	></div>
{/snippet}

{#if pages.length}
	<div class="magazine" bind:this={root} style:--speed="{SPEED}s" style:--ease={EASE}>
		<div
			class="book"
			class:spread
			class:closed-shadow={!spread && !isOpen}
			class:arrived
			class:usable
			style:left="{w / 2 - bookW / 2}px"
			style:top="{h / 2 - pageH / 2}px"
			style:width="{bookW}px"
			style:height="{pageH}px"
			style:transform={bookTransform}
			ontouchstart={onTouchStart}
			ontouchend={onTouchEnd}
			onpointermove={onPointerMove}
			onpointerleave={resetTilt}
		>
			<!-- Tilt layer: leans with the mouse while closed -->
			<div
				class="tilt"
				class:tilting={tilt.on}
				style:transform="rotateX({tilt.x}deg) rotateY({tilt.y}deg)"
				style:transform-origin="{coverLeft + 260}px 50%"
			>
				{#each leaves as leaf, i (i)}
					{@const turned = i < page}
					{#if spread}
						<!-- A leaf turns around its left edge (the spine), front page on one side, back page on the other -->
						<div
							class="leaf"
							class:turn-forward={motion(i) === 'forward'}
							class:turn-back={motion(i) === 'back'}
							style:z-index={zIndex(i)}
							style:--delay="{delay(i)}s"
							style:transform="rotateY({turned ? -180 : 0}deg)"
						>
							<div class="face" class:shadow={i === 0}>
								<MagazinePage page={leaf.front} {issue} height={pageH} />
								<div class="fold fold-front"></div>
								{@render cast('right', motion(i - 1), delay(i - 1))}
								<div class="shade shade-front"></div>
								<div class="shine" class:on={turning === i}></div>
							</div>
							<div class="face back" class:shadow={i === leaves.length - 1}>
								<MagazinePage page={leaf.back} {issue} height={pageH} />
								<div class="fold fold-back"></div>
								{@render cast('left', motion(i + 1), delay(i + 1))}
								<div class="shade shade-back"></div>
							</div>
						</div>
					{:else}
						<!-- Single: a turned page swings away and fades out -->
						<div
							class="leaf face single"
							class:turn-forward={motion(i) === 'forward'}
							class:turn-back={motion(i) === 'back'}
							style:z-index={zIndex(i)}
							style:--delay="{delay(i)}s"
							style:transform="rotateY({turned ? -170 : 0}deg)"
							style:opacity={turned ? 0 : 1}
						>
							<MagazinePage page={leaf.front} {issue} height={pageH} />
							{@render cast('right', motion(i - 1), delay(i - 1))}
							<div class="shade shade-front"></div>
							<div class="shine" class:on={turning === i}></div>
						</div>
					{/if}
				{/each}

				<!-- Glare over the cover, a soft light spot that follows the mouse -->
				<div
					bind:this={coverArea}
					class="glare"
					class:on={tilt.on}
					style:left="{coverLeft}px"
					style:width="520px"
					style:--gx="{tilt.gx}%"
					style:--gy="{tilt.gy}%"
				></div>
			</div>

			<!-- Invisible click areas over the pages: the left page goes back, the
			     right page (or the closed cover) goes forward. Real buttons, so
			     they work with the keyboard and screen readers too. -->
			<button
				class="hit hit-left"
				class:show={usable && isOpen}
				type="button"
				aria-label="Previous page"
				tabindex={usable && isOpen ? 0 : -1}
				onclick={unlessSwiped(back)}
			></button>
			<button
				class="hit hit-right"
				class:show={usable && page < last}
				type="button"
				aria-label={page === 0 ? 'Open the magazine' : 'Next page'}
				tabindex={usable && page < last ? 0 : -1}
				onclick={unlessSwiped(() => go(1))}
			></button>
		</div>

		<!-- Graffiti button while closed: open on the cover, start over on the back cover -->
		<button
			class="cta"
			class:wide={spread}
			class:show={usable && !isOpen}
			type="button"
			tabindex={usable && !isOpen ? 0 : -1}
			onclick={onCta}
		>
			{page === last ? 'Read again' : 'Look inside'}
		</button>

		<!-- Close button while open -->
		<button
			class="close"
			class:show={isOpen}
			type="button"
			aria-label="Close the magazine"
			tabindex={isOpen ? 0 : -1}
			onclick={closeAll}
		>
			<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
				<path d="M6 6l12 12M18 6L6 18" />
			</svg>
		</button>
	</div>
{/if}

<style>
	/* Covers the screen; perspective gives the page turns their depth.
	   Only the magazine catches clicks, not the empty space. */
	.magazine {
		position: absolute;
		inset: 0;
		z-index: 20;
		perspective: 3200px;
		pointer-events: none;
	}

	/* Buttons switch their own clicks on with .show, so hidden ones never catch a click */
	.book {
		pointer-events: auto;
	}

	/* The magazine. Before arriving it is invisible and below the screen; it
	   lands with a soft overshoot, and later moves at page turn speed. */
	.book {
		position: absolute;
		transform-style: preserve-3d;
		opacity: 0;
		touch-action: pan-y;
		transition:
			transform 1.2s cubic-bezier(0.2, 0.9, 0.25, 1),
			opacity 0.6s,
			box-shadow var(--speed);
	}

	.book.arrived {
		opacity: 1;
	}

	.book.usable {
		transition:
			transform var(--speed) var(--ease),
			opacity 0.6s,
			box-shadow var(--speed);
	}

	/* Single layout: a drop shadow under the closed cover */
	.book.closed-shadow {
		box-shadow: 0 24px 60px rgb(0 0 0 / 0.45);
	}

	/* Holds the leaves; leans toward the mouse quickly, settles back slowly */
	.tilt {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
		transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.tilt.tilting {
		transition: transform 0.15s ease-out;
	}

	/* Light spot on the cover; sits just above the pages */
	.glare {
		position: absolute;
		top: 0;
		bottom: 0;
		pointer-events: none;
		transform: translateZ(2px);
		background: radial-gradient(
			circle at var(--gx) var(--gy),
			rgb(255 255 255 / 0.35) 0%,
			rgb(255 255 255 / 0.08) 35%,
			rgb(255 255 255 / 0) 65%
		);
		mix-blend-mode: soft-light;
		opacity: 0;
		transition: opacity 0.4s;
	}

	.glare.on {
		opacity: 1;
	}

	/* Spread leaf: the right half of the book, turning around its left edge */
	.leaf {
		position: absolute;
		top: 0;
		left: 520px;
		width: 520px;
		height: 100%;
		transform-style: preserve-3d;
		transform-origin: left center;
	}

	/* A page turn: the leaf lifts off the paper, tips a little and bends
	   (skew) on the way over, like a real sheet. Turning back plays it in
	   reverse. The end matches the still position, so nothing jumps after. */
	.leaf.turn-forward,
	.leaf.turn-back {
		animation: leaf-turn var(--speed) var(--ease) var(--delay, 0s) both;
	}

	.leaf.turn-back {
		animation-direction: reverse;
	}

	@keyframes leaf-turn {
		0% {
			transform: rotateY(0deg);
		}
		30% {
			transform: rotateY(-40deg) translateZ(14px) rotateZ(-1.2deg) skewY(-2deg);
		}
		50% {
			transform: rotateY(-90deg) translateZ(24px) rotateZ(-1.8deg) skewY(-3.5deg);
		}
		75% {
			transform: rotateY(-148deg) translateZ(10px) rotateZ(-0.6deg) skewY(-1.5deg);
		}
		100% {
			transform: rotateY(-180deg);
		}
	}

	/* A page side; the side facing away is hidden */
	.face {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: #1a1a1a;
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}

	.face.back {
		transform: rotateY(180deg);
	}

	/* Shadow under the closed cover and the back cover */
	.face.shadow {
		box-shadow: 0 24px 60px rgb(0 0 0 / 0.4);
	}

	/* Single leaf: the whole book. It swings away with the same lift and
	   bend, and fades at the end since there is no page behind to land on. */
	.leaf.single {
		left: 0;
	}

	.leaf.single.turn-forward,
	.leaf.single.turn-back {
		animation-name: single-turn;
	}

	@keyframes single-turn {
		0% {
			transform: rotateY(0deg);
			opacity: 1;
		}
		50% {
			transform: rotateY(-85deg) translateZ(24px) rotateZ(-1.8deg) skewY(-3.5deg);
			opacity: 1;
		}
		100% {
			transform: rotateY(-170deg);
			opacity: 0;
		}
	}

	/* Shading while a page stands up: darker towards the free edge, strongest
	   halfway when the page faces sideways. Front darkens going up, back
	   lightens coming down (reverse when turning back). */
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0;
	}

	.shade-front {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.45));
	}

	.shade-back {
		background: linear-gradient(270deg, rgb(0 0 0 / 0.08), rgb(0 0 0 / 0.45));
	}

	.turn-forward .shade-front,
	.turn-back .shade-front {
		animation: shade-up var(--speed) var(--ease) var(--delay, 0s) both;
	}

	.turn-forward .shade-back,
	.turn-back .shade-back {
		animation: shade-down var(--speed) var(--ease) var(--delay, 0s) both;
	}

	.turn-back .shade {
		animation-direction: reverse;
	}

	@keyframes shade-up {
		0% {
			opacity: 0;
		}
		50%,
		100% {
			opacity: 1;
		}
	}

	@keyframes shade-down {
		0%,
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	/* Light fold shadow along the spine */
	.fold {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.fold-front {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.18), rgb(0 0 0 / 0) 4%);
	}

	.fold-back {
		background: linear-gradient(270deg, rgb(0 0 0 / 0.15), rgb(0 0 0 / 0) 4%);
	}

	/* Light that sweeps across the page while it turns, like a lamp catching
	   glossy paper as it bends over */
	.shine {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			105deg,
			rgb(255 255 255 / 0) 30%,
			rgb(255 255 255 / 0.16) 45%,
			rgb(255 255 255 / 0) 55%,
			rgb(0 0 0 / 0.14) 75%,
			rgb(0 0 0 / 0) 95%
		);
		background-size: 300% 100%;
		background-position: 100% 0;
		opacity: 0;
	}

	.shine.on {
		animation: shine-sweep var(--speed) var(--ease) both;
	}

	@keyframes shine-sweep {
		0% {
			opacity: 0;
			background-position: 100% 0;
		}
		25% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			background-position: 0% 0;
		}
	}

	/* Shadow on the page under a turning page, dark at the spine. On the right
	   page it shrinks toward the spine as the page lifts away; on the left page
	   it grows as the page comes down, then the page covers it. */
	.cast {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0;
	}

	.cast-right {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.15) 30%, rgb(0 0 0 / 0) 70%);
		transform-origin: left center;
	}

	.cast-left {
		background: linear-gradient(
			270deg,
			rgb(0 0 0 / 0.5),
			rgb(0 0 0 / 0.15) 30%,
			rgb(0 0 0 / 0) 70%
		);
		transform-origin: right center;
	}

	.cast.moving {
		animation: var(--speed) var(--ease) var(--cast-delay, 0s) both;
	}

	.cast-right.moving {
		animation-name: cast-lift;
	}

	.cast-left.moving {
		animation-name: cast-land;
	}

	.cast.reverse {
		animation-direction: reverse;
	}

	@keyframes cast-lift {
		0% {
			opacity: 1;
			transform: scaleX(1);
		}
		60% {
			opacity: 0.6;
			transform: scaleX(0.35);
		}
		100% {
			opacity: 0;
			transform: scaleX(0.1);
		}
	}

	@keyframes cast-land {
		0%,
		45% {
			opacity: 0;
			transform: scaleX(0.1);
		}
		85% {
			opacity: 0.9;
			transform: scaleX(0.6);
		}
		100% {
			opacity: 0;
			transform: scaleX(1);
		}
	}

	/* Invisible click areas over the pages, lifted above them so they always
	   get the click. Spread: one per page. Single: left third back, rest forward. */
	.hit {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 90;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		transform: translateZ(40px);
		pointer-events: none;
	}

	.hit.show {
		pointer-events: auto;
	}

	.hit-left {
		left: 0;
		width: 35%;
	}

	.hit-right {
		right: 0;
		width: 65%;
	}

	.spread .hit-left,
	.spread .hit-right {
		width: 50%;
	}

	.hit:focus-visible {
		outline: 2px dashed var(--color-accent);
		outline-offset: -6px;
	}

	/* Button in the site style: red graffiti words like the menu and the
	   Digitals links. Narrow screens: centred at the bottom. */
	.cta {
		position: absolute;
		z-index: 30;
		left: 50%;
		bottom: max(20px, 3svh);
		padding: var(--space-xs) var(--space-sm);
		transform: translateX(-50%);
		font-family: var(--font-graffiti);
		font-size: var(--text-md);
		line-height: 1.2;
		letter-spacing: 0;
		text-transform: uppercase;
		white-space: nowrap;
		color: var(--color-accent);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.5s;
	}

	.cta.show {
		opacity: 1;
		pointer-events: auto;
	}

	/* Already red, so hover fades it a little, like the Digitals links */
	.cta.show:hover,
	.cta.show:focus-visible {
		opacity: 0.7;
	}

	/* Round X in the top right while open */
	.close {
		position: absolute;
		top: 16px;
		right: 16px;
		z-index: 100;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.5);
		color: #f1ece2;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.5s;
	}

	.close.show {
		opacity: 1;
		pointer-events: auto;
	}

	.close svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}

	/* Reduced motion: pages and the magazine jump instead of animating */
	@media (prefers-reduced-motion: reduce) {
		.book,
		.book.usable,
		.leaf,
		.leaf.single,
		.shine {
			transition: none;
			animation: none !important;
		}

		.shade,
		.cast {
			animation: none !important;
		}

		.tilt {
			transition: none;
		}
	}
</style>
