<!--
  The flip through magazine on the Portfolio page.
  Two layouts, picked by measuring the screen:
  spread (wider than tall and 900px or more): two pages side by side, each
  leaf has a front and a back page and turns around the spine;
  single (phones, iPad upright): one page at a time, as tall as the screen
  ratio so an open page fills the whole screen.
  Pages turn with a real page curl: the page folds along a line that follows
  its corner, showing the back of the paper on the fold (see #lib/pageCurl.js).
  At rest the corner is folded up a little; pull it to peel the page over,
  or click a page, swipe, or use the arrow keys.
  Closed it shows only the cover (or the back cover at the end). It slides in
  when the intro reaches phase 5 and can be used from phase 6.
  `open` is bound by the page so the wall can dim behind it.
-->

<script>
	import { flip as flipSound } from '#lib/sound.js';
	import { page as appPage } from '$app/state';
	import { t } from '#lib/texts.js';
	import { onMount } from 'svelte';
	import { Spring } from 'svelte/motion';
	import { curl, clampCorner } from '#lib/pageCurl.js';
	import MagazinePage from './MagazinePage.svelte';

	let { issue, pages = [], phase = 0, open = $bindable(false) } = $props();

	// A full page turn in ms, and the easing of the book zooming in and out
	const TURN_MS = 900;
	const EASE = 'cubic-bezier(.65,.05,.25,1)';

	// Page width in page pixels
	const W = 520;

	let root = $state();
	let book = $state();
	let w = $state(1440);
	let h = $state(900);

	// page: how many leaves are turned. Leaves whose corner is being moved are
	// in `moving`: leaf index to { x, y, side }, the corner position and the
	// side the page lies on while it folds ('right' going forward, 'left' back).
	let page = $state(0);
	let moving = $state({});

	// Desktop mouse or a touch screen: decides where the button goes, the size
	// of the resting corner fold, and how the cover tilts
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
	const pageH = $derived(spread ? 700 : Math.max(700, Math.round((W * h) / w)));
	const bookW = $derived(spread ? 2 * W : W);
	// Where the spine is inside the book
	const spineX = $derived(spread ? W : 0);
	// Size of the fold window: big enough to hold a whole page at any angle
	const foldWindow = $derived(Math.ceil(2 * Math.hypot(W, pageH)));

	// On touch screens the button sits under the closed magazine, so the cover
	// is kept a bit smaller there to leave room for it
	const buttonUnder = $derived(!finePointer);

	// Scale and offset of the whole magazine: open it fills the screen,
	// closed it is a cover sized to fit
	const fit = $derived.by(() => {
		const viewOpen = isOpen;
		if (spread) {
			if (viewOpen) return { s: Math.min((w - 32) / bookW, (h - 32) / 700), tx: 0, ty: 0 };
			const s = buttonUnder
				? Math.min((h * 0.68) / 700, (w * 0.42) / W)
				: Math.min((h * 0.78) / 700, (w * 0.45) / W);
			// Closed only one half shows (front cover right of the spine, back
			// cover left of it), so shift that half to the middle of the screen
			return { s, tx: page === 0 ? (-W / 2) * s : (W / 2) * s, ty: buttonUnder ? 0 : h * 0.05 };
		}
		if (viewOpen) return { s: w / W, tx: 0, ty: 0 };
		// Closed on narrow screens the cover sits in the middle, with room for
		// the title above and the button below, and a bit of wall around it
		const s = Math.min((h - 300) / pageH, (w * 0.62) / W);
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

	/* Resting corner folds */

	// The corner of the page you can turn next is folded up a little, like a
	// dog ear. Hovering it on desktop lifts it further; springs make it move
	// like paper. Touch screens keep a slightly bigger fold to show it can be pulled.
	const restFold = () => (finePointer ? 34 : 42);
	const foldRight = new Spring(34, { stiffness: 0.12, damping: 0.45 });
	const foldLeft = new Spring(34, { stiffness: 0.12, damping: 0.45 });

	$effect(() => {
		foldRight.set(restFold(), { instant: true });
		foldLeft.set(restFold(), { instant: true });
	});

	// Corner spots at rest: the right page's corner, and the left page's corner
	const rightRest = () => ({ x: W, y: pageH });
	const leftRest = () => ({ x: -W, y: pageH });

	// The fold shown on a still leaf, or null when it lies flat
	function restingCorner(i) {
		if (!usable) return null;
		if (i === page && page < last) {
			const k = foldRight.current;
			return { x: W - k, y: pageH - k, side: 'right' };
		}
		// In single the previous page is off screen, so it has no visible fold
		if (spread && i === page - 1 && isOpen) {
			const k = foldLeft.current;
			return { x: -W + k, y: pageH - k, side: 'left' };
		}
		return null;
	}

	// Where leaf i's corner is right now (null: lying flat)
	const cornerOf = (i) => moving[i] ?? restingCorner(i);

	/* Turning */

	// Soft start and soft landing, like a hand turning a page
	const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

	// Each moving leaf gets a token, so a newer movement of the same leaf stops the older one
	const tokens = {};
	let alive = true;
	onMount(() => () => (alive = false));

	// Moves leaf i's corner from one spot to another. On the way it rises in a
	// soft arc, the way a hand lifts a page as it turns it over.
	// arc: how high the corner rises (0 keeps the fold straight up and down,
	// a stiff sheet with no curl)
	function moveCorner(i, side, from, to, { ms = TURN_MS, wait = 0, arc = 0.06 } = {}) {
		const token = (tokens[i] = (tokens[i] ?? 0) + 1);
		// A low arc keeps the fold fairly upright, like stiffer magazine paper
		const lift = pageH * arc * Math.min(Math.abs(to.x - from.x) / (2 * W), 1);
		moving[i] = { x: from.x, y: from.y, side };
		if (reducedMotion) ms = 0;
		const start = performance.now() + wait;

		const step = (now) => {
			if (!alive || tokens[i] !== token) return;
			const t = ms ? Math.min(Math.max((now - start) / ms, 0), 1) : 1;
			const e = easeInOut(t);
			moving[i] = {
				x: from.x + (to.x - from.x) * e,
				y: from.y + (to.y - from.y) * e - lift * Math.sin(Math.PI * e),
				side
			};
			if (t < 1) requestAnimationFrame(step);
			else delete moving[i];
		};
		requestAnimationFrame(step);
	}

	// One page forward (1) or back (-1). The corner starts from wherever it is
	// (the resting fold, or a drag) so there is no jump.
	function go(dir) {
		if (!usable || drag || flipping) return;
		if (dir > 0 && page < last) {
			const i = page;
			const from = cornerOf(i) ?? rightRest();
			page += 1;
			flipSound();
			moveCorner(i, 'right', from, leftRest());
		} else if (dir < 0 && page > 0) {
			const i = page - 1;
			const from = cornerOf(i) ?? leftRest();
			page -= 1;
			flipSound();
			moveCorner(i, 'left', from, rightRest());
		}
	}

	// Turn every turned leaf back, the top one first and the cover last, so
	// they land in the right order with the cover on top. The gap between
	// them shrinks for thick magazines so closing never takes long.
	// From the back cover (READ AGAIN) the magazine stays where it is while
	// the pages turn and only then slides to the cover; from an open spread
	// it zooms out straight away.
	// Close the magazine (the X or Escape): every turned leaf turns back
	// quickly, the top one first and the cover last, so the cover lands on top
	function closeAll() {
		if (page === 0 || drag) return;
		const from = page;
		const ms = TURN_MS * 0.85;
		const gap = Math.min(120, 720 / from);
		page = 0;
		for (let i = 0; i < from; i++) {
			const wait = (from - 1 - i) * gap;
			// Quieter and quicker: several pages in a row
			flipSound(wait / 1000, 0.08, (ms / 1000) * 0.85);
			moveCorner(i, 'left', leftRest(), rightRest(), { ms, wait });
		}
	}

	// READ AGAIN: the closed magazine turns over in place, like turning it over
	// in your hands, back cover to front cover. It spins around the middle of
	// the cover, so it never leaves the centre. Halfway, when it is edge on and
	// shows nothing, the pages are put back to the start in one go.
	let flip = $state(0); // degrees the magazine is turned
	let snap = $state(false); // jump the magazine's position without sliding
	let flipping = $state(false);

	function turnOver() {
		if (flipping || drag || busy) return;
		flipping = true;
		resetTilt();
		// Turning the whole magazine over: two swishes, one per half turn
		flipSound();
		flipSound(0.45);
		const half = reducedMotion ? 0 : 450;
		const start = performance.now();
		let swapped = false;

		const step = (now) => {
			if (!alive) return;
			const t = half ? Math.min((now - start) / (half * 2), 1) : 1;
			if (t < 0.5) {
				// First half: speeding up as it goes edge on
				const e = t * 2;
				flip = 90 * e * e;
			} else {
				if (!swapped) {
					swapped = true;
					// Edge on: back to the front cover without the usual slide
					snap = true;
					page = 0;
					requestAnimationFrame(() => requestAnimationFrame(() => (snap = false)));
				}
				// Second half: slowing down as the front cover lands
				const e = (t - 0.5) * 2;
				flip = -90 * (1 - e) * (1 - e);
			}
			if (t < 1) requestAnimationFrame(step);
			else {
				flip = 0;
				flipping = false;
			}
		};
		requestAnimationFrame(step);
	}

	const onCta = () => (page === last ? turnOver() : go(1));

	/* Pulling a corner */

	// Grab the folded corner and pull: the corner follows the finger or mouse.
	// Let go past the middle of the page and it finishes the turn, otherwise
	// it drops back. A tap without moving is a normal page turn.
	let drag = null;

	// Screen position to page pixels (spine at x 0)
	function toPage(event) {
		const rect = book.getBoundingClientRect();
		return {
			x: ((event.clientX - rect.left) / rect.width) * bookW - spineX,
			y: ((event.clientY - rect.top) / rect.height) * pageH
		};
	}

	// While a corner is held, moves and the release are followed on the whole
	// window, so the drag keeps working when the pointer leaves the corner, the
	// magazine or even the browser. Anything that interrupts it (the browser
	// taking the pointer, the window losing focus) ends it the same way as
	// letting go, so a page is never left hanging halfway.
	let dragging = $state(false);
	const dragEvents = [
		['pointermove', onCornerMove],
		['pointerup', onCornerUp],
		['pointercancel', onCornerUp],
		['blur', onCornerUp]
	];

	function onCornerDown(event, dir) {
		if (drag || !usable || (dir > 0 ? page >= last : page <= 0)) return;
		event.preventDefault();
		resetTilt();
		const i = dir > 0 ? page : page - 1;
		drag = {
			i,
			dir,
			side: dir > 0 ? 'right' : 'left',
			start: toPage(event),
			pointer: event.pointerId,
			moved: false
		};
		dragging = true;
		tokens[i] = (tokens[i] ?? 0) + 1; // stop any movement of this leaf
		for (const [type, handler] of dragEvents) addEventListener(type, handler);
	}

	function onCornerMove(event) {
		if (!drag || event.pointerId !== drag.pointer) return;
		const p = toPage(event);
		if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 6) drag.moved = true;
		if (!drag.moved) return;
		moving[drag.i] = { ...clampCorner(p.x, p.y, W, pageH), side: drag.side };
	}

	function onCornerUp(event) {
		if (!drag || (event?.pointerId !== undefined && event.pointerId !== drag.pointer)) return;
		for (const [type, handler] of dragEvents) removeEventListener(type, handler);
		const { i, dir, side, moved } = drag;
		drag = null;
		dragging = false;
		// The release can also land as a click on a page underneath: ignore that
		swipedAt = Date.now();
		if (!moved || !moving[i]) {
			dir > 0 ? go(1) : back();
			return;
		}
		const from = { x: moving[i].x, y: moving[i].y };
		const done = dir > 0 ? from.x < W * 0.5 : from.x > -W * 0.5;
		if (done) {
			page += dir;
			// Let go of a dragged corner: the rest of the turn is quicker
			flipSound(0, 0.14, ((TURN_MS * 0.7) / 1000) * 0.85);
			moveCorner(i, side, from, dir > 0 ? leftRest() : rightRest(), { ms: TURN_MS * 0.7 });
		} else {
			// Back to its resting fold
			const k = (dir > 0 ? foldRight : foldLeft).current;
			const rest = dir > 0 ? { x: W - k, y: pageH - k } : { x: -W + k, y: pageH - k };
			moveCorner(i, side, from, rest, { ms: 450 });
		}
	}

	// Leaving the page while holding a corner also lets go
	onMount(() => () => {
		for (const [type, handler] of dragEvents) removeEventListener(type, handler);
	});

	// Hovering a corner lifts its fold a little further (desktop)
	function liftFold(spring, up) {
		if (finePointer) spring.target = up ? 90 : restFold();
	}

	/* How each leaf is drawn */

	// The fold shape for leaf i, or null when it lies flat
	function shapeOf(i) {
		const c = cornerOf(i);
		if (!c) return null;
		const shape = curl({ x: c.x, y: c.y, side: c.side, W, H: pageH });
		return shape && { ...shape, side: c.side };
	}

	// Only leaves you can see are drawn: the two lying open on top, the ones
	// right under them (they show when a page lifts), and any that move.
	// Every other leaf is hidden, so a long magazine costs no more than a short one.
	function isVisible(i) {
		if (moving[i] || moving[i - 1] || moving[i + 1]) return true;
		return i >= page - 2 && i <= page + 1;
	}

	// Slow connections: every photo of the magazine is fetched and decoded in
	// the background once the cover is in, the pages next to the current one
	// first and then the rest, one at a time so they never fight the cover for
	// bandwidth. Decoded photos are kept, so a page that turns (even quickly,
	// as with READ AGAIN) is always ready and never shows up blank.
	const warmed = new Map();
	let warming = false;

	function warmOrder() {
		const order = [page, page + 1, page - 1, page + 2];
		for (let i = 0; i < leaves.length; i++) order.push(i);
		return order.flatMap((i) => [leaves[i]?.front?.src, leaves[i]?.back?.src]).filter(Boolean);
	}

	async function warmAll() {
		if (warming) return;
		warming = true;
		for (const src of warmOrder()) {
			if (!alive) break;
			if (warmed.has(src)) continue;
			const img = new Image();
			img.decoding = 'async';
			img.src = src;
			warmed.set(src, img);
			await img.decode().catch(() => {});
		}
		warming = false;
	}

	// Start when the magazine has arrived (the cover is loaded by then), and
	// again after a turn so newly near pages move to the front of the queue
	$effect(() => {
		if (!arrived) return;
		void page;
		warmAll();
	});

	// Moving leaves on top, then turned leaves under each other in order, and
	// waiting ones in reverse
	function zIndex(i) {
		// A moving leaf stacks by the side its corner is on: still on the left it
		// lies like a turned page (higher ones on top), past the spine like a
		// waiting page (lower ones on top). Always above the still pages.
		if (moving[i]) return 40 + (moving[i].x < 0 ? i : leaves.length - i);
		return i < page ? i + 1 : leaves.length - i + 10;
	}

	/* Swipe and keyboard */

	// A swipe also fires a click on the page under the finger: ignore that click
	let swipedAt = 0;
	let touchX = null;
	const unlessSwiped = (action) => () => {
		if (Date.now() - swipedAt > 400) action();
	};

	// Corners have their own pull, so a touch on a corner is not a swipe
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

	/* Tilt */

	// While closed the cover leans and a glare follows: with the mouse on
	// desktop, by moving the phone on touch screens
	let tilt = $state({ x: 0, y: 0, gx: 50, gy: 50, on: false });
	let coverArea = $state();
	const tiltable = $derived(usable && !isOpen && !busy && !reducedMotion);

	// nx, ny: 0 to 1 across the cover. range: degrees from one side to the
	// other; the phone leans further than the mouse, so moving it feels strong.
	function setTilt(nx, ny, range = 14) {
		tilt = { x: (0.5 - ny) * range, y: (nx - 0.5) * range, gx: nx * 100, gy: ny * 100, on: true };
	}

	function resetTilt() {
		tilt = { x: 0, y: 0, gx: 50, gy: 50, on: false };
	}

	const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

	function onPointerMove(event) {
		if (event.pointerType !== 'mouse' || !tiltable || drag) return;
		const rect = coverArea.getBoundingClientRect();
		setTilt(
			clamp01((event.clientX - rect.left) / rect.width),
			clamp01((event.clientY - rect.top) / rect.height)
		);
	}

	// Opening or turning straightens the magazine again
	$effect(() => {
		if (!tiltable) resetTilt();
	});

	// Phone tilt: left/right lean (gamma) and forward/back lean (beta) compared
	// to how the phone was held when it started. About 15 degrees of moving the
	// phone gives the full tilt of 30 degrees, so small movements already show.
	// iPhones only give the motion after asking, which must follow a tap.
	let restBeta = null;
	function onOrientation(event) {
		if (finePointer || !tiltable || event.gamma === null) return;
		restBeta ??= event.beta;
		setTilt(clamp01(0.5 + event.gamma / 30), clamp01(0.5 + (event.beta - restBeta) / 30), 30);
	}

	let askedMotion = false;
	function askMotion() {
		if (askedMotion || finePointer) return;
		askedMotion = true;
		globalThis.DeviceOrientationEvent?.requestPermission?.().catch(() => {});
	}

	// Thickness of the closed magazine in page pixels, from how many leaves it has
	const thickness = $derived(Math.min(18, 5 + leaves.length * 1.5));

	// How many leaves are lying on each side, for the thickness of the page
	// edges. A page that is turning counts for neither side until it has
	// landed, so no edge shows on the left before the first page arrives there.
	const rightPages = $derived(leaves.reduce((n, _, i) => n + (i >= page && !moving[i] ? 1 : 0), 0));
	const leftPages = $derived(
		spread ? leaves.reduce((n, _, i) => n + (i < page && !moving[i] ? 1 : 0), 0) : 0
	);

	// Paper edges as thin offset layers (CSS shadows) toward the outer side
	// (dir 1 right, -1 left) and a little down: light paper with fine darker
	// lines between the sheets, about one line per page, up to 8.
	function pageEdges(count, dir) {
		const lines = Math.min(8, Math.max(2, count + 1));
		const layers = [];
		for (let k = 1; k <= lines; k++) {
			const color = k === lines ? '#b8b1a3' : k % 2 ? '#efeae0' : '#d3ccbf';
			layers.push(`${dir * k}px ${k * 0.7}px 0 ${color}`);
		}
		return layers.join(', ');
	}

	// The visible cover: right half when closed on the front, left half on the
	// back cover, the whole book in single layout. The tilt pivots on its centre.
	const coverLeft = $derived(spread ? (page === 0 ? W : 0) : 0);
</script>

<svelte:window onkeydown={onKeydown} ondeviceorientation={onOrientation} onclick={askMotion} />

{#if pages.length}
	<div class="magazine" bind:this={root} style:--ease={EASE}>
		<!-- role + label: the book reacts to swipes and the pointer, so screen
		     readers announce it as one named thing -->
		<div
			bind:this={book}
			role="group"
			aria-label="Magazine"
			class="book"
			class:arrived
			class:usable
			style:left="{w / 2 - bookW / 2}px"
			style:top="{h / 2 - pageH / 2}px"
			style:width="{bookW}px"
			style:height="{pageH}px"
			style:transform={bookTransform}
			style:transition={snap ? 'none' : null}
			ontouchstart={onTouchStart}
			ontouchend={onTouchEnd}
			onpointermove={onPointerMove}
			onpointerleave={resetTilt}
		>
			<!-- The magazine's sides while closed: two strips of page edges standing
			     backwards from the left and right edge of the cover. Flat on, you
			     can't see them; when the magazine tilts or turns over they show its
			     thickness, like the side of a real magazine. Same turn as the layer
			     below, but in real 3D. -->
			<div
				class="sides"
				class:show={!isOpen && arrived && (tilt.on || flipping)}
				class:tilting={tilt.on}
				class:flipping
				style:transform="perspective(1800px) rotateX({tilt.x}deg) rotateY({tilt.y + flip}deg)"
				style:transform-origin="{coverLeft + W / 2}px 50%"
			>
				<div class="side side-left" style:left="{coverLeft}px" style:width="{thickness}px"></div>
				<div
					class="side side-right"
					style:left="{coverLeft + W}px"
					style:width="{thickness}px"
				></div>
			</div>

			<!-- Tilt layer: leans toward the mouse or with the phone while closed -->
			<div
				class="tilt"
				class:tilting={tilt.on}
				class:flipping
				style:transform="perspective(1800px) rotateX({tilt.x}deg) rotateY({tilt.y + flip}deg)"
				style:transform-origin="{coverLeft + W / 2}px 50%"
			>
				<!-- Drop shadow under the closed cover or back cover -->
				<div
					class="cover-shadow"
					class:show={!isOpen && arrived}
					style:left="{coverLeft}px"
					style:width="{W}px"
				></div>

				<!-- Page edges: the stacked paper you see along the side and bottom
				     of a real magazine, under the pages on each side. Thicker the
				     more pages lie there, so it changes as you read. -->
				{#if rightPages > 0}
					<div
						class="stack"
						style:left="{spineX}px"
						style:width="{W}px"
						style:box-shadow={pageEdges(rightPages, 1)}
					></div>
				{/if}
				{#if spread && leftPages > 0}
					<div
						class="stack"
						style:left="{spineX - W}px"
						style:width="{W}px"
						style:box-shadow={pageEdges(leftPages, -1)}
					></div>
				{/if}

				<!-- One layer per leaf, with the spine at its left edge. A leaf lies on
				     the side its corner is on (a page waiting its turn to move stays
				     where it is). Every leaf
				     always has the same parts (both page sides, the fold window and the
				     shading); folding only changes their positions and what is shown,
				     so nothing is rebuilt when a page starts or stops moving. -->
				{#each leaves as leaf, i (i)}
					{@const shape = shapeOf(i)}
					{@const turned = i < page}
					{@const lies = shape
						? shape.side
						: moving[i]
							? moving[i].x < 0
								? 'left'
								: 'right'
							: turned
								? 'left'
								: 'right'}
					{@const flatLeft = lies === 'right' ? 0 : -W}
					<div
						class="leaf"
						class:hidden={!isVisible(i) || (!spread && turned && !shape)}
						style:z-index={zIndex(i)}
						style:left="{spineX}px"
					>
						<!-- Shadow along the fold on the page underneath, kept inside that page -->
						<div class="under-box" class:off={!shape} style:left="{flatLeft}px">
							<div
								class="ray ray-under"
								style:opacity={shape?.amount ?? 0}
								style:transform={shape
									? `translate(${shape.mid.x - flatLeft}px, ${shape.mid.y}px) rotate(${shape.angle}deg)`
									: null}
							></div>
						</div>

						<!-- A window whose edge is the fold line: what is on the lifted side
						     is cut off. The inner layer turns the other way, so the pages
						     inside sit in their normal place. While the page moves only
						     these transforms change. Flat, both are switched off. -->
						<div
							class="half"
							class:flat={!shape}
							style:width="{foldWindow}px"
							style:height="{foldWindow * 2}px"
							style:transform={shape
								? `translate(${shape.mid.x}px, ${shape.mid.y}px) rotate(${shape.keepAngle}deg) translate(0, ${-foldWindow}px)`
								: null}
						>
							<div
								class="half-inner"
								style:height="{pageH}px"
								style:transform={shape
									? `translate(0, ${foldWindow}px) rotate(${-shape.keepAngle}deg) translate(${-shape.mid.x}px, ${-shape.mid.y}px)`
									: null}
							>
								<!-- Both sides of the paper. The side it lies on is flat; the
								     other side is the folded over part (or hidden when flat). -->
								{#each ['front', 'back'] as faceSide (faceSide)}
									{@const flat = faceSide === 'front' ? lies === 'right' : lies === 'left'}
									{@const flap = !flat && !!shape}
									<div
										class="face"
										class:off={!flat && !flap}
										class:flap
										style:left="{flap || faceSide === 'front' ? 0 : -W}px"
										style:transform={flap ? shape.flapTransform : null}
									>
										<MagazinePage page={leaf[faceSide]} {issue} height={pageH} />
										<div
											class="fold fold-{faceSide === 'front' ? 'right' : 'left'}"
											class:off={flap ||
												(faceSide === 'front' && i === 0) ||
												(faceSide === 'back' && i === leaves.length - 1)}
										></div>
										<!-- Light where the paper bends, on the folded part -->
										<div
											class="ray ray-flap"
											class:off={!flap}
											style:transform={flap
												? `translate(${shape.flapRay.x}px, ${shape.flapRay.y}px) rotate(${shape.flapRay.angle}deg)`
												: null}
										></div>
									</div>
								{/each}
							</div>
						</div>
					</div>
				{/each}

				<!-- Darkening while the magazine turns over, strongest edge on -->
				<div
					class="flip-shade"
					style:left="{coverLeft}px"
					style:width="{W}px"
					style:opacity={(Math.abs(flip) / 90) * 0.45}
				></div>

				<!-- Glare over the cover, a soft light spot that follows the tilt -->
				<div
					bind:this={coverArea}
					class="glare"
					class:on={tilt.on}
					class:strong={!finePointer}
					style:left="{coverLeft}px"
					style:width="{W}px"
					style:--gx="{tilt.gx}%"
					style:--gy="{tilt.gy}%"
				></div>
			</div>

			<!-- Invisible click areas over the pages: the left page goes back, the
			     right page (or the closed cover) goes forward -->
			<button
				class="hit hit-left"
				class:wide={spread}
				class:show={usable && isOpen}
				type="button"
				aria-label="Previous page"
				tabindex={usable && isOpen ? 0 : -1}
				onclick={unlessSwiped(back)}
			></button>
			<button
				class="hit hit-right"
				class:wide={spread}
				class:show={usable && page < last}
				type="button"
				aria-label={page === 0 ? 'Open the magazine' : 'Next page'}
				tabindex={usable && page < last ? 0 : -1}
				onclick={unlessSwiped(() => go(1))}
			></button>

			<!-- Grab areas over the folded corners. The fold you see is the page
			     itself; these only catch the pointer, and hide while a page moves.
			     Keyboard users have the page buttons above, so these skip the tab order. -->
			<button
				class="corner corner-left"
				class:show={usable && isOpen && (!busy || dragging)}
				type="button"
				aria-label="Pull the page back"
				tabindex="-1"
				onpointerdown={(event) => onCornerDown(event, -1)}
				onpointerenter={() => liftFold(foldLeft, true)}
				onpointerleave={() => liftFold(foldLeft, false)}
			></button>
			<button
				class="corner corner-right"
				class:show={usable && page < last && (!busy || dragging)}
				type="button"
				aria-label="Pull the page over"
				tabindex="-1"
				onpointerdown={(event) => onCornerDown(event, 1)}
				onpointerenter={() => liftFold(foldRight, true)}
				onpointerleave={() => liftFold(foldRight, false)}
			></button>
		</div>

		<!-- Graffiti button while closed: open on the cover, start over on the
		     back cover. Desktop: bottom right corner. Touch screens: under the cover. -->
		<button
			class="cta"
			class:corner-spot={!buttonUnder}
			class:show={usable && !isOpen && !busy && !flipping}
			style:top={buttonUnder ? `${coverBottom + 18}px` : null}
			type="button"
			tabindex={usable && !isOpen ? 0 : -1}
			onclick={onCta}
		>
			{t(appPage.data.texts, page === last ? 'portfolio.read_again' : 'portfolio.look_inside')}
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
			transform 0.9s var(--ease),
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

	/* Turning over is moved frame by frame from the script */
	.tilt.flipping {
		transition: none;
	}

	/* Shade over the cover while it turns over */
	.flip-shade {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 72;
		background: #000;
		pointer-events: none;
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

	/* The sides layer: turns exactly like the tilt layer, in real 3D */
	.sides {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
		pointer-events: none;
		opacity: 0;
		transition:
			transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 0.2s;
	}

	.sides.show {
		opacity: 1;
	}

	.sides.tilting {
		transition:
			transform 0.15s ease-out,
			opacity 0.2s;
	}

	.sides.flipping {
		transition: opacity 0.2s;
	}

	/* A side of the magazine: page edges seen from the side, fine light and
	   dark lines along its length, slightly shaded. Hinged on the cover edge
	   and folded 90 degrees backwards. */
	.side {
		position: absolute;
		top: 0;
		height: 100%;
		transform-origin: 0 50%;
		transform: rotateY(90deg);
		background:
			linear-gradient(90deg, rgb(0 0 0 / 0.05), rgb(0 0 0 / 0.25)),
			repeating-linear-gradient(90deg, #f1ece2 0 1.4px, #cbc4b6 1.4px 2.2px);
	}

	/* Holds the page edge shadows; sits under all the pages. No colour of its
	   own, so only the edges outside the page ever show. */
	.stack {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 0;
		pointer-events: none;
	}

	/* A leaf: a zero width layer at the spine; its pages hang left or right of it */
	.leaf {
		position: absolute;
		top: 0;
		width: 0;
		height: 100%;
		pointer-events: none;
	}

	/* Leaves out of sight are not drawn at all */
	.leaf.hidden {
		display: none;
	}

	/* One page side, 520 page pixels wide */
	.face {
		position: absolute;
		top: 0;
		width: 520px;
		height: 100%;
		transform-origin: 0 0;
	}

	/* The fold window: its left edge is the fold line, everything on its
	   side of the fold shows. It and its inner layer only ever move, so the
	   browser keeps the drawn photos and just shifts them each frame. */
	.half {
		position: absolute;
		top: 0;
		left: 0;
		overflow: hidden;
		transform-origin: 0 0;
		will-change: transform;
	}

	.half-inner {
		position: absolute;
		top: 0;
		left: 0;
		transform-origin: 0 0;
		will-change: transform;
	}

	/* Flat page: no fold window, nothing is cut off */
	.half.flat {
		overflow: visible;
	}

	/* Parts not in use right now */
	.off {
		display: none;
	}

	/* The folded part: the other side of the page, mirrored over the fold */
	.flap {
		left: 0;
		overflow: hidden;
	}

	/* Keeps the shadow on the page underneath inside that page */
	.under-box {
		position: absolute;
		top: 0;
		width: 520px;
		height: 100%;
		overflow: hidden;
		pointer-events: none;
	}

	/* Light fold shadow along the spine */
	.fold {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.fold-right {
		background: linear-gradient(90deg, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0) 5%);
	}

	.fold-left {
		background: linear-gradient(270deg, rgb(0 0 0 / 0.18), rgb(0 0 0 / 0) 5%);
	}

	/* A long band starting on the fold line and pointing along `angle`;
	   its gradient gives the shading next to the fold */
	.ray {
		position: absolute;
		top: 0;
		left: 0;
		width: 900px;
		height: 2000px;
		margin-top: -1000px;
		transform-origin: 0 50%;
		pointer-events: none;
		will-change: transform;
	}

	/* On the page underneath: dark right at the fold, fading out */
	.ray-under {
		background: linear-gradient(
			90deg,
			rgb(0 0 0 / 0.5) 0,
			rgb(0 0 0 / 0.22) 14px,
			rgb(0 0 0 / 0.06) 60px,
			rgb(0 0 0 / 0) 140px
		);
	}

	/* On the flap: a light edge where the paper bends, then a soft shade */
	.ray-flap {
		background: linear-gradient(
			90deg,
			rgb(255 255 255 / 0.32) 0,
			rgb(255 255 255 / 0.08) 10px,
			rgb(0 0 0 / 0) 40px,
			rgb(0 0 0 / 0.06) 140px,
			rgb(0 0 0 / 0.16) 420px,
			rgb(0 0 0 / 0.18) 900px
		);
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
		opacity: 0;
		transition: opacity 0.4s;
	}

	/* Blending is costly, so it is only switched on while the glare shows */
	/* Stronger light on phones, to go with their bigger tilt */
	.glare.strong {
		background: radial-gradient(
			circle at var(--gx) var(--gy),
			rgb(255 255 255 / 0.6) 0%,
			rgb(255 255 255 / 0.18) 35%,
			rgb(255 255 255 / 0) 70%
		);
	}

	.glare.on {
		opacity: 1;
		mix-blend-mode: soft-light;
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

	.hit.wide {
		width: 50%;
	}

	.hit:focus-visible {
		outline: 2px dashed var(--color-accent);
		outline-offset: -6px;
	}

	/* Grab area over a folded corner, above the click areas. Invisible: the
	   fold under it is the page itself. */
	.corner {
		position: absolute;
		bottom: 0;
		z-index: 90;
		width: 110px;
		height: 110px;
		padding: 0;
		border: 0;
		background: none;
		cursor: grab;
		touch-action: none;
		pointer-events: none;
	}

	.corner:active {
		cursor: grabbing;
	}

	.corner.show {
		pointer-events: auto;
	}

	.corner-right {
		right: 0;
	}

	.corner-left {
		left: 0;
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
