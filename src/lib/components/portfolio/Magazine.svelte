<!--
  The flip through magazine on the Portfolio page.
  Two layouts, picked by measuring the screen:
  spread (wider than tall and 900px or more): two pages side by side, each
  leaf has a front and a back page and turns around the spine;
  single (phones, iPad upright): one page at a time, as tall as the screen
  ratio so an open page fills the whole screen.
  A turning page bends like paper: each page is cut into vertical strips that
  hinge on each other, so the outer edge curls ahead of the spine.
  Pages turn by clicking a page, dragging a folded corner, swiping, or the
  arrow keys. Closed it shows only the cover (or the back cover at the end).
  It slides in when the intro reaches phase 5 and can be used from phase 6.
  `open` is bound by the page so the wall can dim behind it.
-->

<script>
	import { onMount } from 'svelte';
	import MagazinePage from './MagazinePage.svelte';

	let { issue, pages = [], phase = 0, open = $bindable(false) } = $props();

	// A full page turn in ms, and the easing of the book zooming in and out
	const TURN_MS = 1000;
	const EASE = 'cubic-bezier(.65,.05,.25,1)';

	// Strips per page for the bend, and how far the page bends at most (degrees
	// over the whole page). More strips is smoother but heavier.
	const STRIPS = 6;
	const BEND = 80;

	let root = $state();
	let book = $state();
	let w = $state(1440);
	let h = $state(900);

	// page: how many leaves are turned. Leaves that are moving right now are in
	// `moving` (leaf index to { p, dir }): p is how far it is turned, 0 flat on
	// the right to 1 flat on the left; dir is 1 turning forward, -1 back.
	let page = $state(0);
	let moving = $state({});

	// Desktop mouse or a touch screen: decides where the button goes and how
	// the cover tilts (mouse or moving the phone)
	let finePointer = $state(true);
	let reducedMotion = $state(false);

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
	const busy = $derived(Object.keys(moving).length > 0);

	// Tell the page (wall dimming, title hiding)
	$effect(() => {
		open = isOpen;
	});

	// Page height in page pixels: 700 in spread, the screen ratio in single
	const pageH = $derived(spread ? 700 : Math.max(700, Math.round((520 * h) / w)));
	const bookW = $derived(spread ? 1040 : 520);

	// On touch screens the button sits under the closed magazine, so the cover
	// is kept a bit smaller there to leave room for it
	const buttonUnder = $derived(!finePointer);

	// Scale and offset of the whole magazine: open it fills the screen,
	// closed it is a cover sized to fit
	const fit = $derived.by(() => {
		if (spread) {
			if (isOpen) return { s: Math.min((w - 32) / 1040, (h - 32) / 700), tx: 0, ty: 0 };
			const s = buttonUnder
				? Math.min((h * 0.68) / 700, (w * 0.42) / 520)
				: Math.min((h * 0.78) / 700, (w * 0.45) / 520);
			// Only one half is visible when closed, so shift it to the middle
			return { s, tx: page === 0 ? -260 * s : 260 * s, ty: buttonUnder ? 0 : h * 0.05 };
		}
		if (isOpen) return { s: w / 520, tx: 0, ty: 0 };
		// Closed on narrow screens the cover sits in the middle, with room for
		// the title above and the button below
		const s = Math.min((h - 210) / pageH, (w * 0.74) / 520);
		return { s, tx: 0, ty: -10 };
	});

	// Where the bottom of the closed cover is on screen, for the button under it
	const coverBottom = $derived(h / 2 + fit.ty + (pageH * fit.s) / 2);

	// Before arriving it waits below the screen, a little rotated
	const bookTransform = $derived(
		`translate(${fit.tx}px, ${arrived ? fit.ty : fit.ty + h * 0.9}px) scale(${fit.s}) rotate(${arrived ? 0 : -9}deg)`
	);

	onMount(() => {
		finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
		reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
	});

	// Measure the screen. Switching layout starts again at the cover, since a
	// page number means something different in the other layout.
	$effect(() => {
		const observer = new ResizeObserver(() => {
			const nw = root.clientWidth;
			const nh = root.clientHeight;
			const wasSpread = w >= 900 && w > h;
			w = nw;
			h = nh;
			if (wasSpread !== (nw >= 900 && nw > nh)) {
				page = 0;
				moving = {};
			}
		});
		observer.observe(root);
		return () => observer.disconnect();
	});

	/* ---------- Turning ---------- */

	// Soft start and soft landing, like a hand turning a page
	const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

	// Each moving leaf gets a token, so a newer movement of the same leaf stops the older one
	const tokens = {};
	let alive = true;

	// Animates leaf i from turn `from` to `to` with requestAnimationFrame. JS
	// instead of CSS so the bend, shading and shadows all follow the same value,
	// and a drag can hand over to it smoothly.
	function animate(i, from, to, { ms = TURN_MS * Math.abs(to - from), wait = 0 } = {}) {
		const token = (tokens[i] = (tokens[i] ?? 0) + 1);
		const dir = to > from ? 1 : -1;
		moving[i] = { p: from, dir };
		if (reducedMotion) ms = 0;
		const start = performance.now() + wait;

		const step = (now) => {
			if (!alive || tokens[i] !== token) return;
			const t = ms ? Math.min(Math.max((now - start) / ms, 0), 1) : 1;
			moving[i] = { p: from + (to - from) * easeInOut(t), dir };
			if (t < 1) requestAnimationFrame(step);
			else delete moving[i];
		};
		requestAnimationFrame(step);
	}

	onMount(() => () => (alive = false));

	// How far leaf i is turned right now
	const turnOf = (i) => moving[i]?.p ?? (i < page ? 1 : 0);

	// One page forward (1) or back (-1)
	function go(dir) {
		if (!usable) return;
		// Read where the leaf is before changing the page, which moves its resting spot
		if (dir > 0 && page < last) {
			const i = page;
			const from = turnOf(i);
			page += 1;
			animate(i, from, 1);
		} else if (dir < 0 && page > 0) {
			const i = page - 1;
			const from = turnOf(i);
			page -= 1;
			animate(i, from, 0);
		}
	}

	// Flip every turned leaf back, the last one first, 120ms apart, and zoom
	// out to the cover
	function closeAll() {
		if (page === 0) return;
		const from = page;
		const turns = Array.from({ length: from }, (_, i) => turnOf(i));
		page = 0;
		for (let i = 0; i < from; i++) {
			animate(i, turns[i], 0, { ms: TURN_MS * 0.9, wait: (from - 1 - i) * 120 });
		}
	}

	// Back from the first spread closes the magazine instead of a plain turn
	const back = () => (page === 1 ? closeAll() : go(-1));

	// LOOK INSIDE opens, READ AGAIN on the back cover closes back to the cover
	const onCta = () => (page === last ? closeAll() : go(1));

	/* ---------- Dragging a corner ---------- */

	// Grab the folded corner and pull: the page follows the finger or mouse.
	// Let go past a third of the way and it finishes the turn, otherwise it
	// falls back. A tap without moving is a normal page turn.
	let drag = null;

	function onCornerDown(event, dir) {
		if (!usable || (dir > 0 ? page >= last : page <= 0)) return;
		event.preventDefault();
		// Keep getting the moves even when the pointer leaves the small corner
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			// Some browsers refuse capture for odd pointers; the drag still works on the corner
		}
		const i = dir > 0 ? page : page - 1;
		drag = { i, dir, x0: event.clientX, moved: false, rect: book.getBoundingClientRect() };
		tokens[i] = (tokens[i] ?? 0) + 1; // stop any animation on this leaf
		moving[i] = { p: turnOf(i), dir };
	}

	function onCornerMove(event) {
		if (!drag) return;
		const { rect, dir, i } = drag;
		if (Math.abs(event.clientX - drag.x0) > 6) drag.moved = true;
		// Across the whole book width from the corner's edge to the other edge
		const p =
			dir > 0
				? (rect.right - event.clientX) / rect.width
				: 1 - (event.clientX - rect.left) / rect.width;
		moving[i] = { p: Math.min(Math.max(p, 0), 1), dir };
	}

	function onCornerUp() {
		if (!drag) return;
		const { i, dir, moved } = drag;
		drag = null;
		const p = moving[i]?.p ?? 0;
		const done = !moved || (dir > 0 ? p > 0.33 : p < 0.67);
		if (done) {
			page += dir;
			animate(i, p, dir > 0 ? 1 : 0);
		} else {
			animate(i, p, dir > 0 ? 0 : 1, { ms: 450 });
		}
	}

	/* ---------- How a leaf looks at turn p ---------- */

	// Spine angle of the leaf: a full half turn in spread, almost one in single
	const baseAngle = (p) => (spread ? -180 : -170) * p;

	// Bend between strips: strongest halfway, the outer edge runs ahead of the
	// direction of the turn
	const jointAngle = (m) => (m ? (-m.dir * BEND * Math.sin(m.p * Math.PI)) / (STRIPS - 1) : 0);

	// Turned leaves lie under each other in order, waiting ones on top in
	// reverse, moving ones above all (in the order they would land)
	function zIndex(i) {
		const m = moving[i];
		if (m) return 40 + (m.p > 0.5 ? i : leaves.length - i);
		return i < page ? i + 1 : leaves.length - i + 10;
	}

	// Darkening of a page side as it stands up, plus a little more on the
	// strips further out while the page is bent
	function shadeOf(i, side, k) {
		const m = moving[i];
		if (!m) return 0;
		const up = side === 'front' ? Math.min(m.p * 2, 1) : Math.min((1 - m.p) * 2, 1);
		return up * 0.35 + Math.sin(m.p * Math.PI) * (k / STRIPS) * 0.2;
	}

	// Shadow a moving leaf throws on the page under it: on the right page it
	// shrinks toward the spine as the page lifts, on the left page it grows as
	// the page comes down and is then covered by it
	function castRight(i) {
		const m = moving[i - 1];
		return m ? { opacity: (1 - m.p) * 0.85, scale: 1 - m.p * 0.85 } : null;
	}

	function castLeft(i) {
		const m = moving[i + 1];
		if (!m || m.p < 0.5) return null;
		return { opacity: Math.sin((m.p - 0.5) * 2 * Math.PI) * 0.8, scale: m.p };
	}

	/* ---------- Swipe and keyboard ---------- */

	// A swipe also fires a click on the page under the finger: ignore that click
	let swipedAt = 0;
	let touchX = null;
	const unlessSwiped = (action) => () => {
		if (Date.now() - swipedAt > 400) action();
	};

	// Corners have their own drag, so a touch on a corner is not a swipe
	function onTouchStart(event) {
		touchX = event.target.closest('.corner') ? null : event.touches[0].clientX;
	}

	// Swipe left for the next page, right to go back (40px or more)
	function onTouchEnd(event) {
		if (touchX === null) return;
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

	/* ---------- Tilt ---------- */

	// While closed the cover leans and a glare follows: with the mouse on
	// desktop, by moving the phone on touch screens
	let tilt = $state({ x: 0, y: 0, gx: 50, gy: 50, on: false });
	let coverArea = $state();
	const tiltable = $derived(usable && !isOpen && !busy && !reducedMotion);

	// nx, ny: 0 to 1 across the cover
	function setTilt(nx, ny) {
		tilt = { x: (0.5 - ny) * 14, y: (nx - 0.5) * 14, gx: nx * 100, gy: ny * 100, on: true };
	}

	function resetTilt() {
		tilt = { x: 0, y: 0, gx: 50, gy: 50, on: false };
	}

	function onPointerMove(event) {
		if (event.pointerType !== 'mouse' || !tiltable || drag) return;
		const rect = coverArea.getBoundingClientRect();
		const clamp = (v) => Math.min(Math.max(v, 0), 1);
		setTilt(
			clamp((event.clientX - rect.left) / rect.width),
			clamp((event.clientY - rect.top) / rect.height)
		);
	}

	// Opening or turning straightens the magazine again
	$effect(() => {
		if (!tiltable) resetTilt();
	});

	// Phone tilt: left/right lean (gamma) and forward/back lean (beta) compared
	// to how the phone was held when it started, about 25 degrees for a full tilt.
	// iPhones only give the motion after asking, which must follow a tap.
	let restBeta = null;
	function onOrientation(event) {
		if (finePointer || !tiltable || event.gamma === null) return;
		restBeta ??= event.beta;
		const clamp = (v) => Math.min(Math.max(v, 0), 1);
		setTilt(clamp(0.5 + event.gamma / 50), clamp(0.5 + (event.beta - restBeta) / 50));
	}

	let askedMotion = false;
	function askMotion() {
		if (askedMotion || finePointer) return;
		askedMotion = true;
		DeviceOrientationEvent?.requestPermission?.().catch(() => {});
	}

	// The visible cover: right half when closed on the front, left half on the
	// back cover, the whole book in single layout. The tilt pivots on its centre.
	const coverLeft = $derived(spread ? (page === 0 ? 520 : 0) : 0);
</script>

<svelte:window onkeydown={onKeydown} ondeviceorientation={onOrientation} onclick={askMotion} />

<!-- One strip of a leaf (k from the spine), with the strips further out
     nested inside it so each one hinges on the one before. Each strip shows
     its slice of the front page and, turned around, of the back page.
     A leaf that is lying still is one single strip (count 1), so no seams
     show; it is cut into strips only while it moves. -->
{#snippet strip(i, leaf, k, joint, count)}
	{@const sw = 520 / count}
	<div
		class="strip"
		style:left="{k === 0 ? 0 : sw}px"
		style:width="{sw}px"
		style:transform="rotateY({k === 0 ? baseAngle(turnOf(i)) : joint}deg)"
	>
		<div class="slice" style:width="{count > 1 ? sw + 2 : sw}px">
			{@render sheet(i, leaf.front, 'front', -k * sw, k)}
		</div>
		<div class="slice back" style:width="{count > 1 ? sw + 2 : sw}px">
			{@render sheet(i, leaf.back, 'back', -(520 - (k + 1) * sw), k)}
		</div>
		{#if k < count - 1}
			{@render strip(i, leaf, k + 1, joint, count)}
		{/if}
	</div>
{/snippet}

<!-- A whole page with its overlays, shifted so the slice shows the right part -->
{#snippet sheet(i, content, side, offset, k)}
	{@const cast = side === 'front' ? castRight(i) : castLeft(i)}
	<div class="sheet" style:left="{offset}px">
		<MagazinePage page={content} {issue} height={pageH} />
		<div class="fold fold-{side}"></div>
		{#if cast}
			<div
				class="cast cast-{side}"
				style:opacity={cast.opacity}
				style:transform="scaleX({cast.scale})"
			></div>
		{/if}
		<div class="shade shade-{side}" style:opacity={shadeOf(i, side, k)}></div>
	</div>
{/snippet}

{#if pages.length}
	<div class="magazine" bind:this={root} style:--ease={EASE}>
		<div
			bind:this={book}
			class="book"
			class:spread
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
			<!-- Tilt layer: leans toward the mouse or with the phone while closed -->
			<div
				class="tilt"
				class:tilting={tilt.on}
				style:transform="perspective(1800px) rotateX({tilt.x}deg) rotateY({tilt.y}deg)"
				style:transform-origin="{coverLeft + 260}px 50%"
			>
				<!-- Drop shadow under the closed cover or back cover -->
				<div
					class="cover-shadow"
					class:show={!isOpen && arrived}
					style:left="{coverLeft}px"
					style:width="520px"
				></div>

				<!-- Each leaf in its own layer with its own perspective, so leaves
				     never cut through each other and the stacking stays clean -->
				{#each leaves as leaf, i (i)}
					{@const m = moving[i]}
					<div
						class="leaf-layer"
						style:z-index={zIndex(i)}
						style:opacity={!spread && m
							? Math.min(1, (1 - m.p) / 0.3)
							: !spread && i < page
								? 0
								: 1}
					>
						<div class="leaf" style:left="{spread ? 520 : 0}px">
							{@render strip(i, leaf, 0, jointAngle(m), m ? STRIPS : 1)}
						</div>
					</div>
				{/each}

				<!-- Glare over the cover, a soft light spot that follows the tilt -->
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
			     right page (or the closed cover) goes forward -->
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

			<!-- Folded page corners: tap to turn, or grab and pull the page over -->
			<button
				class="corner corner-left"
				class:show={usable && isOpen}
				type="button"
				aria-label="Previous page"
				tabindex={usable && isOpen ? 0 : -1}
				onpointerdown={(event) => onCornerDown(event, -1)}
				onpointermove={onCornerMove}
				onpointerup={onCornerUp}
				onpointercancel={onCornerUp}
				onkeydown={(event) => event.key === 'Enter' && back()}
			></button>
			<button
				class="corner corner-right"
				class:show={usable && page < last}
				type="button"
				aria-label={page === 0 ? 'Open the magazine' : 'Next page'}
				tabindex={usable && page < last ? 0 : -1}
				onpointerdown={(event) => onCornerDown(event, 1)}
				onpointermove={onCornerMove}
				onpointerup={onCornerUp}
				onpointercancel={onCornerUp}
				onkeydown={(event) => event.key === 'Enter' && go(1)}
			></button>
		</div>

		<!-- Graffiti button while closed: open on the cover, start over on the
		     back cover. Desktop: bottom right corner. Touch screens: under the cover. -->
		<button
			class="cta"
			class:corner-spot={!buttonUnder}
			class:show={usable && !isOpen && !busy}
			style:top={buttonUnder ? `${coverBottom + 18}px` : null}
			type="button"
			tabindex={usable && !isOpen ? 0 : -1}
			onclick={onCta}
		>
			{page === last ? 'Read again' : 'Look inside'}
		</button>

		<!-- Scribbled X, like the one in the site menu, while open -->
		<button
			class="close"
			class:show={isOpen}
			type="button"
			aria-label="Close the magazine"
			tabindex={isOpen ? 0 : -1}
			onclick={closeAll}
		>
			<span class="close-line close-line-1"></span>
			<span class="close-line close-line-2"></span>
		</button>
	</div>
{/if}

<style>
	/* Covers the screen. Only the magazine and the shown buttons catch clicks. */
	.magazine {
		position: absolute;
		inset: 0;
		z-index: 20;
		pointer-events: none;
	}

	/* The magazine. Before arriving it is invisible and below the screen; it
	   lands with a soft overshoot, and later zooms at page turn speed. */
	.book {
		position: absolute;
		opacity: 0;
		touch-action: pan-y;
		pointer-events: auto;
		transition:
			transform 1.2s cubic-bezier(0.2, 0.9, 0.25, 1),
			opacity 0.6s;
	}

	.book.arrived {
		opacity: 1;
	}

	.book.usable {
		transition:
			transform 1s var(--ease),
			opacity 0.6s;
	}

	/* Holds the leaves; leans quickly toward the pointer, settles back slowly */
	.tilt {
		position: absolute;
		inset: 0;
		transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.tilt.tilting {
		transition: transform 0.15s ease-out;
	}

	.cover-shadow {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 0;
		box-shadow: 0 24px 60px rgb(0 0 0 / 0.42);
		opacity: 0;
		transition: opacity 0.6s;
	}

	.cover-shadow.show {
		opacity: 1;
	}

	/* One leaf, in a layer the size of the book with its own 3D depth */
	.leaf-layer {
		position: absolute;
		inset: 0;
		perspective: 2600px;
		perspective-origin: 50% 50%;
		pointer-events: none;
	}

	/* The leaf turns around its left edge (the spine) */
	.leaf {
		position: absolute;
		top: 0;
		width: 520px;
		height: 100%;
		transform-style: preserve-3d;
	}

	/* A strip of the page, hinged on its left edge. Strips nest, so turning
	   one carries every strip further out with it. */
	.strip {
		position: absolute;
		top: 0;
		height: 100%;
		transform-style: preserve-3d;
		transform-origin: left center;
	}

	/* What the strip shows on each side. While bending it is 2px wider than
	   the strip (set in the markup) so no gap shows between strips. */
	.slice {
		position: absolute;
		top: 0;
		left: 0;
		height: 100%;
		overflow: hidden;
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}

	.slice.back {
		transform: rotateY(180deg);
	}

	/* The full page inside a slice, moved so the right part shows */
	.sheet {
		position: absolute;
		top: 0;
		width: 520px;
		height: 100%;
	}

	.fold,
	.cast,
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* Light fold shadow along the spine */
	.fold-front {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.18), rgb(0 0 0 / 0) 4%);
	}

	.fold-back {
		background: linear-gradient(270deg, rgb(0 0 0 / 0.15), rgb(0 0 0 / 0) 4%);
	}

	/* Shadow from a turning page, darkest at the spine */
	.cast-front {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.15) 30%, rgb(0 0 0 / 0) 70%);
		transform-origin: left center;
	}

	.cast-back {
		background: linear-gradient(
			270deg,
			rgb(0 0 0 / 0.5),
			rgb(0 0 0 / 0.15) 30%,
			rgb(0 0 0 / 0) 70%
		);
		transform-origin: right center;
	}

	/* Darkening as a page stands up, strongest toward the free edge */
	.shade {
		opacity: 0;
	}

	.shade-front {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.5));
	}

	.shade-back {
		background: linear-gradient(270deg, rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.5));
	}

	/* Light spot on the cover, above the pages */
	.glare {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 70;
		pointer-events: none;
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

	/* Invisible click areas over the pages. Spread: one per page.
	   Single: left third back, the rest forward. */
	.hit {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 80;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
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

	/* Folded page corner (page pixels, scaled with the magazine): the dark
	   triangle is the page behind, the light one the curled paper. Above the
	   click areas; it grows a little on hover and can be dragged. */
	.corner {
		--size: 64px;
		position: absolute;
		bottom: 0;
		z-index: 90;
		width: var(--size);
		height: var(--size);
		padding: 0;
		border: 0;
		cursor: grab;
		touch-action: none;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 0.4s,
			width 0.3s cubic-bezier(0.3, 1.4, 0.5, 1),
			height 0.3s cubic-bezier(0.3, 1.4, 0.5, 1);
	}

	.corner:active {
		cursor: grabbing;
	}

	.corner.show {
		opacity: 1;
		pointer-events: auto;
	}

	.corner:hover,
	.corner:focus-visible {
		--size: 80px;
	}

	.corner-right {
		right: 0;
		background: linear-gradient(
			315deg,
			rgb(10 10 10 / 0.85) 0 50%,
			#f4f1ea 50%,
			#e2ddd2 72%,
			#b9b3a7 100%
		);
	}

	.corner-left {
		left: 0;
		background: linear-gradient(
			45deg,
			rgb(10 10 10 / 0.85) 0 50%,
			#f4f1ea 50%,
			#e2ddd2 72%,
			#b9b3a7 100%
		);
	}

	/* Button in the site style: red graffiti words like the menu and the
	   Digitals links. Touch screens: centred just under the closed cover
	   (top is set from the script). */
	.cta {
		position: absolute;
		z-index: 30;
		left: 50%;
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

	/* Desktop: bottom right corner of the screen */
	.cta.corner-spot {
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

	/* Scribbled X from the site menu (the same two SVG lines used as masks),
	   white with a soft shadow so it reads on any photo */
	.close {
		position: absolute;
		top: 16px;
		right: 12px;
		z-index: 100;
		display: grid;
		place-items: center;
		width: 99px;
		height: 60px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--color-white);
		filter: drop-shadow(0 1px 4px rgb(0 0 0 / 0.6));
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.5s;
	}

	.close.show {
		opacity: 1;
		pointer-events: auto;
	}

	.close-line {
		grid-area: 1 / 1;
		width: 87px;
		height: 13px;
		background-color: currentColor;
		mask-size: 100% 100%;
		mask-repeat: no-repeat;
		transition: transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1);
	}

	.close-line-1 {
		mask-image: url('/icons/close-line-1.svg');
		transform: rotate(13.7deg);
	}

	.close-line-2 {
		mask-image: url('/icons/close-line-2.svg');
		transform: rotate(-13.7deg);
	}

	/* Hover: the X opens up a little */
	.close:hover .close-line-1,
	.close:focus-visible .close-line-1 {
		transform: rotate(18deg) scale(1.05);
	}

	.close:hover .close-line-2,
	.close:focus-visible .close-line-2 {
		transform: rotate(-18deg) scale(1.05);
	}

	/* Reduced motion: no zoom or tilt animation (page turns jump in the script) */
	@media (prefers-reduced-motion: reduce) {
		.book,
		.book.usable,
		.tilt {
			transition: none;
		}
	}
</style>
