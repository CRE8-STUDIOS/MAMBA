<!--
  Page transition: when you go to another page, someone spray paints the
  screen white. The can starts in the top left corner and goes back and forth
  in rows down to the bottom right corner. The paint is only tiny dots, which
  build up into a full layer where the strokes overlap. The new page loads
  underneath, then the white fades away to show it.
  Drawn on one canvas above everything, so it works in every browser. Skipped
  with reduced motion, on the first visit and when only the query changes.
-->

<script>
	import { onNavigate } from '$app/navigation';

	// How long one row of spraying and the fade out take (ms)
	const ROW_MS = 320;
	const FADE_MS = 600;

	// A few different dot clouds, so the paint doesn't repeat a pattern
	const STAMPS = 4;

	let canvas = $state();
	let active = $state(false);
	let fading = $state(false);

	// Random number around 0 that follows a bell curve, so most dots land in
	// the middle of the spray and fewer towards the edge, like a real can
	const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());

	// Slow at both ends of a row, where the arm turns around
	const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2;

	// One spray shot drawn once on its own small canvas: thousands of tiny
	// white dots, dense in the middle, thin overspray around it. Sprayed onto
	// the screen many times along the path, the dots stack up into a layer.
	function makeStamp(r, dpr) {
		const size = Math.ceil(r * 2.6 * dpr);
		const stamp = document.createElement('canvas');
		stamp.width = stamp.height = size;
		const ctx = stamp.getContext('2d');
		const c = size / 2;
		const sigma = r * 0.42 * dpr;
		const count = Math.round(r * r * 0.5);
		for (let i = 0; i < count; i++) {
			const x = c + gauss() * sigma;
			const y = c + gauss() * sigma;
			const s = (0.5 + Math.random() * 1.3) * dpr;
			ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + Math.random() * 0.6})`;
			ctx.fillRect(x, y, s, s);
		}
		return stamp;
	}

	// Sprays the screen in rows: left to right, down a bit, right to left,
	// and so on until the bottom right corner. The hand isn't perfectly
	// steady, so every row wobbles a little.
	function spray() {
		return new Promise((resolve) => {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			const w = innerWidth;
			const h = innerHeight;
			const ctx = canvas.getContext('2d');

			canvas.width = w * dpr;
			canvas.height = h * dpr;
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			// An odd number of rows so the last one ends on the right. The
			// spray is wide enough that neighbouring rows overlap.
			let rows = Math.max(3, Math.min(9, Math.round(h / 190)));
			if (rows % 2 === 0) rows++;
			const gap = h / rows;
			const r = gap * 0.95;
			const stamps = Array.from({ length: STAMPS }, () => makeStamp(r, dpr));
			const half = stamps[0].width / 2;

			// Each row gets its own small wobble and tilt
			const wobble = Array.from({ length: rows }, () => ({
				tilt: (Math.random() - 0.5) * gap * 0.35,
				amp: gap * (0.08 + Math.random() * 0.1),
				freq: 2 + Math.random() * 3,
				phase: Math.random() * Math.PI * 2
			}));

			// Where the can is at time t (0 to 1 over the whole spray)
			const total = rows * ROW_MS;
			const can = (t) => {
				const row = Math.min(rows - 1, Math.floor(t * rows));
				const local = ease(t * rows - row);
				const dir = row % 2 === 0 ? local : 1 - local;
				const wb = wobble[row];
				const x = -r * 0.4 + dir * (w + r * 0.8);
				const y = gap * (row + 0.5) + wb.tilt * (dir - 0.5) + wb.amp * Math.sin(dir * wb.freq * Math.PI + wb.phase);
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
			// together, so fast moves still leave an even stroke
			const step = (now) => {
				const t = Math.min((now - start) / total, 1);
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
		canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
		active = false;
		fading = false;
	}

	// Cover before the page changes, fade out once the new page is in. Returning
	// the promise makes SvelteKit wait with the switch until the screen is covered.
	onNavigate((navigation) => {
		if (!navigation.from || !navigation.to) return;
		if (navigation.from.url.pathname === navigation.to.url.pathname) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		active = true;
		fading = false;
		const covered = spray();
		navigation.complete
			.then(() => covered)
			.then(() => {
				fading = true;
				return new Promise((r) => setTimeout(r, FADE_MS));
			})
			.catch(() => {})
			// Also when the page change failed or was cancelled: never leave paint behind
			.finally(reset);
		return covered;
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
