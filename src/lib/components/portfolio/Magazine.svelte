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
			const s = Math.min((h * 0.66) / 700, (w * 0.36) / 520);
			// Only one half is visible when closed, so shift it to the middle
			return { s, tx: page === 0 ? -260 * s : 260 * s, ty: h * 0.06 };
		}
		if (isOpen) return { s: w / 520, tx: 0, ty: 0 };
		// Closed on narrow screens the cover sits low, under the top of the graffiti
		const coverTop = (w < 600 ? 74 : 110) + w * 0.68 * 0.72;
		const s = Math.min((h - 84 - coverTop) / pageH, (w * 0.74) / 520);
		return { s, tx: 0, ty: coverTop + (pageH * s) / 2 - h / 2 };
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
		} else if (dir < 0 && page > 0) {
			page -= 1;
			turning = page;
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
</script>

<svelte:window onkeydown={onKeydown} />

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
		>
			{#each leaves as leaf, i (i)}
				{@const turned = i < page}
				{#if spread}
					<!-- A leaf turns around its left edge (the spine), front page on one side, back page on the other -->
					<div
						class="leaf"
						style:z-index={zIndex(i)}
						style:transition-delay="{delay(i)}s"
						style:transform="rotateY({turned ? -180 : 0}deg)"
					>
						<div class="face" class:shadow={i === 0}>
							<MagazinePage page={leaf.front} {issue} height={pageH} />
							<div class="fold fold-front"></div>
							<div class="shine" class:on={turning === i}></div>
						</div>
						<div class="face back" class:shadow={i === leaves.length - 1}>
							<MagazinePage page={leaf.back} {issue} height={pageH} />
							<div class="fold fold-back"></div>
						</div>
					</div>
				{:else}
					<!-- Single: a turned page swings away and fades out -->
					<div
						class="leaf face single"
						style:z-index={zIndex(i)}
						style:transition-delay="{delay(i)}s"
						style:transform="rotateY({turned ? -170 : 0}deg)"
						style:opacity={turned ? 0 : 1}
					>
						<MagazinePage page={leaf.front} {issue} height={pageH} />
						<div class="shine" class:on={turning === i}></div>
					</div>
				{/if}
			{/each}

			<!-- Folded page corners: bottom left goes back, bottom right goes forward -->
			<button
				class="curl curl-left"
				class:show={usable && isOpen}
				type="button"
				aria-label="Previous page"
				tabindex={usable && isOpen ? 0 : -1}
				onclick={unlessSwiped(back)}
			></button>
			<button
				class="curl curl-right"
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
	   Only the magazine and buttons catch clicks, not the empty space. */
	.magazine {
		position: absolute;
		inset: 0;
		z-index: 20;
		perspective: 3200px;
		pointer-events: none;
	}

	.magazine button,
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

	/* Spread leaf: the right half of the book, turning around its left edge */
	.leaf {
		position: absolute;
		top: 0;
		left: 520px;
		width: 520px;
		height: 100%;
		transform-style: preserve-3d;
		transform-origin: left center;
		transition: transform var(--speed) var(--ease);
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

	/* Single leaf: the whole book, fades while it swings away */
	.leaf.single {
		left: 0;
		transition:
			transform var(--speed) var(--ease),
			opacity var(--speed);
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

	/* Shine that passes over the page while it turns */
	.shine {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			105deg,
			rgb(0 0 0 / 0) 40%,
			rgb(255 255 255 / 0.08) 60%,
			rgb(0 0 0 / 0.12) 85%
		);
		opacity: 0;
		transition: opacity calc(var(--speed) / 2);
	}

	.shine.on {
		opacity: 1;
	}

	/* Folded page corner: dark triangle (the page behind) and a curled paper
	   triangle with a soft shadow. It grows a little on hover. */
	.curl {
		--size: 60px;
		position: absolute;
		bottom: 0;
		z-index: 90;
		width: var(--size);
		height: var(--size);
		padding: 0;
		border: 0;
		cursor: pointer;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 0.4s,
			transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1);
	}

	.spread .curl {
		--size: 46px;
	}

	.curl.show {
		opacity: 1;
		pointer-events: auto;
	}

	.curl:hover,
	.curl:focus-visible {
		transform: scale(1.2);
	}

	.curl-right {
		right: 0;
		transform-origin: bottom right;
		background: linear-gradient(315deg, rgb(10 10 10 / 0.88) 0 50%, #f4f1ea 50%, #e2ddd2 72%, #b9b3a7 100%);
		filter: drop-shadow(-4px -4px 6px rgb(0 0 0 / 0.35));
	}

	.curl-left {
		left: 0;
		transform-origin: bottom left;
		background: linear-gradient(45deg, rgb(10 10 10 / 0.88) 0 50%, #f4f1ea 50%, #e2ddd2 72%, #b9b3a7 100%);
		filter: drop-shadow(4px -4px 6px rgb(0 0 0 / 0.35));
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

	/* Wide screens: bottom right corner */
	.cta.wide {
		left: auto;
		right: 48px;
		bottom: 40px;
		transform: none;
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
		}
	}
</style>
