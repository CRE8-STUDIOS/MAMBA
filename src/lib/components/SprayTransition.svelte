<!--
  Page transition: when you go to another page, white paint gets sprayed over
  the screen from left to right: a wobbly fuzzy edge, a spray can zig-zagging
  up and down along it and the odd drip running down. The new page loads
  underneath, then the white fades away to show it.
  Drawn on one canvas above everything, so it works in every browser. Skipped
  with reduced motion, on the first visit and when only the query changes.
-->

<script>
	import { onNavigate } from '$app/navigation';

	// How long the spray sweep and the fade out take (ms)
	const COVER_MS = 1100;
	const FADE_MS = 600;

	let canvas = $state();
	let active = $state(false);
	let fading = $state(false);

	// Slow start, quick middle, slow end, like an arm moving the can
	const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

	// White with some see through, for the mist and the spray cloud
	const white = (alpha) => `rgba(255, 255, 255, ${alpha})`;

	// Random number around 0, bunched in the middle, for the spray cloud
	const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

	// Soft round puff of paint, see through towards the outside
	function puff(ctx, x, y, r, alpha) {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, white(alpha));
		g.addColorStop(0.6, white(alpha * 0.6));
		g.addColorStop(1, white(0));
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	}

	// One shot of the can: a dense soft core, a wider mist and loose speckles
	function shot(ctx, x, y, r) {
		puff(ctx, x, y, r * 1.3, 0.35);
		puff(ctx, x, y, r * 0.6, 0.8);
		ctx.fillStyle = white(0.95);
		for (let i = 0; i < 70; i++) {
			const size = Math.random() * 2.6 + 0.5;
			ctx.fillRect(x + gauss() * r * 1.7, y + gauss() * r * 1.7, size, size);
		}
	}

	// Sprays the screen white from left to right over `ms`. The paint edge is
	// wobbly and keeps moving, a spray can zig-zags up and down along it, and
	// now and then the paint runs down in a drip. Behind the edge it is solid.
	function sweep(ms) {
		return new Promise((resolve) => {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			const w = innerWidth;
			const h = innerHeight;
			const ctx = canvas.getContext('2d');

			canvas.width = w * dpr;
			canvas.height = h * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);

			// Size of the spray cloud, how far the edge wobbles, and how far the
			// front has to travel so the wobbly edge is fully off screen at the end
			const r = Math.max(60, Math.min(140, Math.min(w, h) * 0.14));
			const wobble = Math.max(40, w * 0.14);
			const travel = w + wobble * 2 + r * 3;

			// The edge shape: a few waves with random sizes and positions, which
			// slowly shift while spraying so it never looks like a straight line
			const waves = [0.9, 0.45, 0.2].map((len, i) => ({
				freq: (Math.PI * 2) / (h * len * (0.7 + Math.random() * 0.6)),
				phase: Math.random() * Math.PI * 2,
				speed: (Math.random() - 0.5) * 6,
				size: [0.55, 0.3, 0.15][i]
			}));
			const edge = (y, t, front) =>
				front +
				wobble * waves.reduce((sum, v) => sum + v.size * Math.sin(y * v.freq + v.phase + t * v.speed), 0);

			// The can goes up and down a few times while moving right, starting
			// at a random height
			const passes = 4 + Math.random() * 2;
			const offset = Math.random() * Math.PI * 2;
			const canY = (t) => h / 2 + h * 0.6 * Math.sin(t * Math.PI * passes + offset);

			const drips = [];
			const start = performance.now();
			let lastT = 0;

			const step = (now) => {
				const t = Math.min((now - start) / ms, 1);
				const front = ease(t) * travel - wobble - r;

				// Solid paint up to a bit behind the wobbly edge
				ctx.fillStyle = '#fff';
				ctx.beginPath();
				ctx.moveTo(0, -10);
				for (let y = -10; y <= h + 10; y += 8) ctx.lineTo(edge(y, t, front) - r * 1.4, y);
				ctx.lineTo(0, h + 10);
				ctx.fill();

				// Mist and speckles all along the edge, so it is fuzzy everywhere
				for (let i = 0; i < 18; i++) {
					const y = Math.random() * h;
					puff(ctx, edge(y, t, front) - r * (0.4 + Math.random()), y, r * (0.6 + Math.random() * 0.8), 0.3);
				}
				ctx.fillStyle = white(0.9);
				for (let i = 0; i < 160; i++) {
					const y = Math.random() * h;
					const x = edge(y, t, front) - r * 1.2 + Math.random() ** 2 * r * 2.2;
					const size = Math.random() * 2.2 + 0.5;
					ctx.fillRect(x, y, size, size);
				}

				// The can: fill in its path since the last frame in small steps,
				// so fast moves still leave a continuous stroke
				const from = { x: edge(canY(lastT), lastT, ease(lastT) * travel - wobble - r), y: canY(lastT) };
				const to = { x: edge(canY(t), t, front), y: canY(t) };
				const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (r * 0.35)));
				for (let i = 1; i <= steps; i++) {
					const x = from.x + ((to.x - from.x) * i) / steps;
					const y = from.y + ((to.y - from.y) * i) / steps;
					shot(ctx, x, y, r);
					if (Math.random() < 0.05 && drips.length < 14) {
						drips.push({
							x: x + gauss() * r * 0.5,
							y: y + r * 0.3,
							len: 0,
							max: 40 + Math.random() * 160,
							width: 2 + Math.random() * 4,
							speed: 2 + Math.random() * 4
						});
					}
				}
				lastT = t;

				// Drips run down slowly and stop with a drop at the end
				ctx.fillStyle = '#fff';
				for (const d of drips) {
					if (d.len >= d.max) continue;
					const grow = Math.min(d.speed, d.max - d.len);
					ctx.fillRect(d.x - d.width / 2, d.y + d.len, d.width, grow + 1);
					d.len += grow;
					ctx.beginPath();
					ctx.arc(d.x, d.y + d.len, d.width * 0.85, 0, Math.PI * 2);
					ctx.fill();
				}

				if (t < 1) requestAnimationFrame(step);
				else {
					// Make sure nothing shows through at the end
					ctx.fillStyle = '#fff';
					ctx.fillRect(0, 0, w, h);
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
		const covered = sweep(COVER_MS);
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
