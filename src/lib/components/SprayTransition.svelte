<!--
  Page transition: when you go to another page, graffiti gets sprayed all over
  the screen (bursts of red, light blue, yellow and black with speckled edges
  and the odd drip) until it is covered. The new page loads underneath, then
  the paint is sprayed away in bursts to show it.
  Drawn on one canvas above everything, so it works in every browser. Skipped
  with reduced motion, on the first visit and when only the query changes.
-->

<script>
	import { onNavigate } from '$app/navigation';

	// The graffiti colours from the Portfolio wall, plus black
	const COLORS = ['#8B1712', '#7ED3D6', '#FFF05A', '#111111'];

	// How long covering and uncovering take (ms)
	const COVER_MS = 480;
	const REVEAL_MS = 520;

	let canvas = $state();
	let active = $state(false);

	// Hands out every cell of a grid over the screen in random order, so the
	// bursts spread all over and together leave no gaps
	function cells(w, h, size) {
		const list = [];
		for (let y = 0; y < h + size; y += size) {
			for (let x = 0; x < w + size; x += size) list.push({ x, y });
		}
		for (let i = list.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[list[i], list[j]] = [list[j], list[i]];
		}
		return list;
	}

	// Colour with some see through, for the spray mist around a burst
	const mist = (hex, alpha) => {
		const n = parseInt(hex.slice(1), 16);
		return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
	};

	// One spray burst: a lumpy blob of overlapping shapes, a soft mist around
	// it like a spray can makes, speckles flying off, and now and then a thick
	// sprayed stroke like a tag or a drip running down. Erasing uses the same
	// shapes to spray the paint away.
	function burst(ctx, x, y, r, color, erase) {
		ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';

		// Mist: fades out from the blob's edge
		const halo = ctx.createRadialGradient(x, y, r * 0.55, x, y, r * 1.25);
		halo.addColorStop(0, mist(color, 0.9));
		halo.addColorStop(1, mist(color, 0));
		ctx.fillStyle = halo;
		ctx.beginPath();
		ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
		ctx.fill();

		// Lumpy core: a few circles around the centre, together bigger than r * 0.8
		ctx.fillStyle = color;
		for (let i = 0; i < 6; i++) {
			const a = Math.random() * Math.PI * 2;
			const d = Math.random() * r * 0.25;
			ctx.beginPath();
			ctx.arc(
				x + Math.cos(a) * d,
				y + Math.sin(a) * d,
				r * (0.62 + Math.random() * 0.25),
				0,
				Math.PI * 2
			);
			ctx.fill();
		}
		ctx.beginPath();
		ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
		ctx.fill();

		// Speckles, denser close to the blob
		for (let i = 0; i < 260; i++) {
			const a = Math.random() * Math.PI * 2;
			const d = r * (0.85 + Math.random() ** 2 * 0.75);
			const size = Math.random() * 3 + 0.6;
			ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, size, size);
		}

		if (erase) return;

		// Now and then a thick sprayed stroke across the burst
		if (Math.random() < 0.3) {
			const a = Math.random() * Math.PI * 2;
			const len = r * (1.2 + Math.random());
			ctx.strokeStyle = color;
			ctx.lineCap = 'round';
			ctx.lineWidth = r * (0.18 + Math.random() * 0.15);
			ctx.beginPath();
			ctx.moveTo(x - Math.cos(a) * len, y - Math.sin(a) * len);
			ctx.quadraticCurveTo(
				x + (Math.random() - 0.5) * r,
				y + (Math.random() - 0.5) * r,
				x + Math.cos(a) * len,
				y + Math.sin(a) * len
			);
			ctx.stroke();
		}

		// And sometimes a drip with a drop at the end
		if (Math.random() < 0.35) {
			const dx = x + (Math.random() - 0.5) * r;
			const len = r * (0.6 + Math.random() * 0.9);
			const width = 3 + Math.random() * 5;
			ctx.fillRect(dx, y + r * 0.5, width, len);
			ctx.beginPath();
			ctx.arc(dx + width / 2, y + r * 0.5 + len, width * 0.9, 0, Math.PI * 2);
			ctx.fill();
		}
	}

	// Sprays all the cells over `ms`, a few each frame
	function spray(erase, ms) {
		return new Promise((resolve) => {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			const w = innerWidth;
			const h = innerHeight;
			const ctx = canvas.getContext('2d');

			if (!erase) {
				canvas.width = w * dpr;
				canvas.height = h * dpr;
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				ctx.clearRect(0, 0, w, h);
			}

			// Bigger bursts on bigger screens; the core always overlaps the
			// neighbouring cells so the screen ends up fully covered
			const size = Math.max(110, Math.min(w, h) / 4.5);
			const list = cells(w, h, size);
			const start = performance.now();
			let done = 0;

			const step = (now) => {
				const t = Math.min((now - start) / ms, 1);
				const target = Math.ceil(list.length * t);
				for (; done < target; done++) {
					const c = list[done];
					const x = c.x + (Math.random() - 0.5) * size * 0.4;
					const y = c.y + (Math.random() - 0.5) * size * 0.4;
					const r = size * (0.95 + Math.random() * 0.35);
					const color = COLORS[Math.floor(Math.random() * COLORS.length)];
					burst(ctx, x, y, r, color, erase);
				}
				if (t < 1) requestAnimationFrame(step);
				else {
					if (erase) ctx.clearRect(0, 0, w, h);
					resolve();
				}
			};
			requestAnimationFrame(step);
		});
	}

	// Cover before the page changes, uncover once the new page is in. Returning
	// the promise makes SvelteKit wait with the switch until the screen is covered.
	onNavigate((navigation) => {
		if (!navigation.from || !navigation.to) return;
		if (navigation.from.url.pathname === navigation.to.url.pathname) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		active = true;
		const covered = spray(false, COVER_MS);
		navigation.complete
			.then(() => covered)
			.then(() => spray(true, REVEAL_MS))
			.catch(() => {})
			.finally(() => {
				// Also when the page change failed or was cancelled: never leave paint behind
				canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
				active = false;
			});
		return covered;
	});
</script>

<canvas bind:this={canvas} class="spray" class:active aria-hidden="true"></canvas>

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
</style>
