<!--
  Page transition: when you go to another page, white paint gets sprayed over
  the screen from left to right, with a soft misty edge and speckles in front
  of it like a spray can. The new page loads underneath, then the white fades
  away to show it.
  Drawn on one canvas above everything, so it works in every browser. Skipped
  with reduced motion, on the first visit and when only the query changes.
-->

<script>
	import { onNavigate } from '$app/navigation';

	// How long the spray sweep and the fade out take (ms)
	const COVER_MS = 520;
	const FADE_MS = 380;

	let canvas = $state();
	let active = $state(false);
	let fading = $state(false);

	// Slow start, quick middle, slow end, like an arm moving the can
	const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

	// White with some see through, for the mist at the edge of the paint
	const white = (alpha) => `rgba(255, 255, 255, ${alpha})`;

	// Sprays the screen white from left to right over `ms`. Each frame the
	// paint front moves on: everything behind it is solid, the front itself is
	// a soft uneven mist with speckles flying out ahead of it.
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

			// Width of the misty edge, and how far the front has to travel so
			// the mist is fully off screen at the end
			const feather = Math.max(80, w * 0.12);
			const travel = w + feather * 1.5;
			const start = performance.now();

			const step = (now) => {
				const t = Math.min((now - start) / ms, 1);
				const front = ease(t) * travel;

				// Solid paint behind the mist
				ctx.fillStyle = '#fff';
				ctx.fillRect(0, 0, Math.max(0, front - feather), h);

				// Soft puffs along the front at random heights, so the edge is
				// uneven instead of a straight line
				for (let i = 0; i < 14; i++) {
					const x = front - feather * (0.2 + Math.random() * 0.8);
					const y = Math.random() * h;
					const r = feather * (0.5 + Math.random() * 0.7);
					const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
					puff.addColorStop(0, white(0.35));
					puff.addColorStop(1, white(0));
					ctx.fillStyle = puff;
					ctx.fillRect(x - r, y - r, r * 2, r * 2);
				}

				// Speckles flying ahead of the front, denser close to it
				ctx.fillStyle = white(0.9);
				for (let i = 0; i < 220; i++) {
					const x = front - feather * 0.6 + Math.random() ** 2 * feather * 1.2;
					const y = Math.random() * h;
					const size = Math.random() * 2.4 + 0.5;
					ctx.fillRect(x, y, size, size);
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
