<!--
  Page transition: when you go to another page, someone spray paints the
  screen white. The can starts in the top left corner and goes back and forth
  in rows down to the bottom right corner. The paint is only tiny dots, which
  build up into a full layer where the strokes overlap. The new page loads
  underneath, then the white fades away to show it.
  Drawn on one canvas above everything, so it works in every browser. Links
  are normal links, so without JavaScript the site just switches pages.
  Skipped for back/forward, with reduced motion, on the first visit and when
  only the query changes. The page switch never waits more than about a second.
-->

<script>
	import { beforeNavigate, onNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import * as sound from '#lib/sound.js';

	// How long the whole spray and the fade out take (ms). The new page loads
	// while the spray runs, so most of this time isn't extra waiting.
	const COVER_MS = 1000;
	const FADE_MS = 500;

	// The page switch never waits longer than this for the paint, even if
	// the animation stalls (slow phone, tab in the background)
	const MAX_WAIT_MS = COVER_MS + 300;

	// A few different dot clouds, so the paint doesn't repeat a pattern
	const STAMPS = 4;

	let canvas = $state();
	let active = $state(false);
	let fading = $state(false);

	// The spray that is running now, and a counter so an old spray stops
	// drawing when you click another link halfway through
	let current = null;
	let run = 0;

	// Set once the page switch has taken over the spray; if it never does
	// (the click was cancelled), the paint is cleared on its own
	let claimed = false;

	// Random number around 0 that follows a bell curve, so most dots land in
	// the middle of the spray and fewer towards the edge, like a real can
	const gauss = () =>
		Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());

	// Slow at both ends of a row, where the arm turns around
	const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2;

	// One spray shot drawn once on its own small canvas: thousands of tiny
	// white dots, dense in the middle, thin overspray around it. Sprayed onto
	// the screen many times along the path, the dots stack up into a layer.
	// Dots are grouped by see-through level so the colour is only set a few times.
	function makeStamp(r, dpr) {
		const size = Math.ceil(r * 2.6 * dpr);
		const stamp = document.createElement('canvas');
		stamp.width = stamp.height = size;
		const ctx = stamp.getContext('2d');
		const c = size / 2;
		const sigma = r * 0.42 * dpr;
		const count = Math.round(r * r * 0.5);
		ctx.fillStyle = '#fff';
		for (const alpha of [0.4, 0.6, 0.8, 0.95]) {
			ctx.globalAlpha = alpha;
			for (let i = 0; i < count / 4; i++) {
				const s = (0.5 + Math.random() * 1.3) * dpr;
				ctx.fillRect(c + gauss() * sigma, c + gauss() * sigma, s, s);
			}
		}
		return stamp;
	}

	// How many rows and how big the spray is for the current screen. An odd
	// number of rows so the last one ends on the right; the spray is wide
	// enough that neighbouring rows overlap.
	function layout() {
		const dpr = Math.min(devicePixelRatio || 1, 2);
		const w = innerWidth;
		const h = innerHeight;
		let rows = Math.max(3, Math.min(9, Math.round(h / 190)));
		if (rows % 2 === 0) rows++;
		const gap = h / rows;
		return { dpr, w, h, rows, gap, r: gap * 0.95 };
	}

	// The dot clouds only depend on the screen size, so they are made once
	// and reused for every page change until the window is resized
	let cache = { key: '', stamps: [] };
	function getStamps(r, dpr) {
		const key = `${Math.round(r)}-${dpr}`;
		if (cache.key !== key) {
			cache = { key, stamps: Array.from({ length: STAMPS }, () => makeStamp(r, dpr)) };
		}
		return cache.stamps;
	}

	// Sprays the screen in rows: left to right, down a bit, right to left,
	// and so on until the bottom right corner. The hand isn't perfectly
	// steady, so every row wobbles a little. Resolves when the screen is white.
	function spray(id) {
		return new Promise((resolve) => {
			const { dpr, w, h, rows, gap, r } = layout();
			const ctx = canvas.getContext('2d');

			canvas.width = w * dpr;
			canvas.height = h * dpr;
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			const stamps = getStamps(r, dpr);
			const half = stamps[0].width / 2;

			// Each row gets its own small wobble and tilt
			const wobble = Array.from({ length: rows }, () => ({
				tilt: (Math.random() - 0.5) * gap * 0.35,
				amp: gap * (0.08 + Math.random() * 0.1),
				freq: 2 + Math.random() * 3,
				phase: Math.random() * Math.PI * 2
			}));

			// Where the can is at time t (0 to 1 over the whole spray)
			const can = (t) => {
				const row = Math.min(rows - 1, Math.floor(t * rows));
				const local = ease(t * rows - row);
				const dir = row % 2 === 0 ? local : 1 - local;
				const wb = wobble[row];
				const x = -r * 0.4 + dir * (w + r * 0.8);
				const y =
					gap * (row + 0.5) +
					wb.tilt * (dir - 0.5) +
					wb.amp * Math.sin(dir * wb.freq * Math.PI + wb.phase);
				return { x: x * dpr, y: y * dpr, row };
			};

			// Sprays one shot at a spot, turned randomly so the stamps look different
			const shoot = (x, y) => {
				ctx.save();
				ctx.translate(x, y);
				ctx.rotate(Math.random() * Math.PI * 2);
				ctx.drawImage(stamps[Math.floor(Math.random() * STAMPS)], -half, -half);
				ctx.restore();
			};

			const start = performance.now();
			let last = can(0);
			shoot(last.x, last.y);

			// Each frame, fill in the path since the last frame with shots close
			// together, so fast moves still leave an even stroke. The frame time
			// can be a bit before `start`, so t is kept between 0 and 1.
			const step = (now) => {
				if (id !== run) return resolve();
				const t = Math.max(0, Math.min((now - start) / COVER_MS, 1));
				const next = can(t);
				if (next.row === last.row) {
					const dist = Math.hypot(next.x - last.x, next.y - last.y);
					const n = Math.max(1, Math.ceil(dist / (r * dpr * 0.1)));
					for (let i = 1; i <= n; i++) {
						shoot(last.x + ((next.x - last.x) * i) / n, last.y + ((next.y - last.y) * i) / n);
					}
				} else shoot(next.x, next.y);
				last = next;

				if (t < 1) requestAnimationFrame(step);
				else {
					// Close any last pinholes; by now the screen is white anyway
					ctx.fillStyle = '#fff';
					ctx.fillRect(0, 0, canvas.width, canvas.height);
					resolve();
				}
			};
			requestAnimationFrame(step);
		});
	}

	// Clears the canvas and hides it again
	function reset() {
		canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
		active = false;
		fading = false;
	}

	// Resolves after ms, used so nothing can keep the page switch waiting
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));

	// Make the dot clouds while the browser is idle after the first load, so
	// the first click doesn't have to wait for them
	onMount(() => {
		const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
		idle(() => {
			const { r, dpr } = layout();
			getStamps(r, dpr);
		});
	});

	// Start spraying the moment a link is clicked, so the new page loads at
	// the same time. Skipped for back/forward (that should feel instant),
	// links that leave the site, when only the query changes, and with
	// reduced motion. Any error just means no animation, never a stuck page.
	beforeNavigate((navigation) => {
		current = null;
		if (!navigation.from || !navigation.to || navigation.willUnload) return;
		if (navigation.type === 'popstate') return;
		if (navigation.from.url.pathname === navigation.to.url.pathname) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (!canvas?.getContext('2d')) return;

		const id = ++run;
		active = true;
		fading = false;
		claimed = false;
		current = spray(id).catch(() => {});
		// Shake the can, then the hiss for as long as the screen is sprayed
		sound.rattle();
		sound.spray(COVER_MS / 1000, 0.12, 0.2);
		current
			.then(() => wait(4000))
			.then(() => {
				if (id === run && !claimed) reset();
			});
	});

	// Hold the page switch until the screen is covered (but never longer than
	// MAX_WAIT_MS), then fade the paint away once the new page is in
	onNavigate((navigation) => {
		const covered = current;
		if (!covered) return;
		const id = run;
		claimed = true;

		navigation.complete
			.then(() => covered)
			.then(() => {
				if (id !== run) return;
				fading = true;
				return wait(FADE_MS);
			})
			.catch(() => {})
			.finally(() => {
				// Also when the page change failed or was cancelled: never leave paint behind
				if (id === run) reset();
			});

		return Promise.race([covered, wait(MAX_WAIT_MS)]);
	});
</script>

<canvas
	bind:this={canvas}
	class="spray"
	class:active
	class:fading
	style="--fade: {FADE_MS}ms"
	aria-hidden="true"
></canvas>

<style>
	/* Above everything, never in the way of clicks, hidden when not spraying */
	.spray {
		position: fixed;
		inset: 0;
		z-index: 1000;
		width: 100%;
		height: 100%;
		pointer-events: none;
		visibility: hidden;
	}

	.spray.active {
		visibility: visible;
	}

	/* Fade the white away to show the new page */
	.spray.fading {
		opacity: 0;
		transition: opacity var(--fade) ease-out;
	}
</style>
