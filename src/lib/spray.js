// Spray paint for the menu: the nozzle path over the menu words, the drips and
// the animation that sprays the words when the menu opens. Also sprayWord(),
// which sprays the big filter name on the Work grids. Both play a spray hiss
// (#lib/sound.js) while they paint.
// Plain canvas + CSS masks, no libraries. Coordinates are CSS px relative to
// the top-left corner of the menu card.

import { spray as spraySound } from '#lib/sound.js';

// Timing (ms). Three words ≈ 800ms in total.
const WORD_MS = 230; // one sweep of the nozzle across a word
const MOVE_MS = 50; // moving to the start of the next word, trigger released
const DRIP_MS = 180; // drips growing after the last word

// ---------------------------------------------------------------------------
// Nozzle path — the one place the route is defined, so the painter character
// can follow exactly the same path later.
// ---------------------------------------------------------------------------

// One sweep left→right per word, with a short move (no paint) to the next word.
// `lines` are the words' boxes: [{ left, right, y }] with y the vertical middle.
// Returns { points, duration }: each point has x, y, t (0–1 over the whole
// animation) and spray (whether paint comes out on the way to that point).
function getNozzlePath(lines) {
	const duration = lines.length * WORD_MS + (lines.length - 1) * MOVE_MS;
	const points = [];
	let time = 0;
	lines.forEach((line, i) => {
		if (i > 0) time += MOVE_MS;
		points.push({ x: line.left, y: line.y, t: time / duration, spray: false });
		time += WORD_MS;
		// Ends 2px lower: a hand-held stroke is never perfectly level
		points.push({ x: line.right, y: line.y + 2, t: time / duration, spray: true });
	});
	return { points, duration };
}

// Nozzle position at progress t (0–1), and whether it's spraying there.
function pointAt(path, t) {
	const { points } = path;
	let i = 1;
	while (i < points.length - 1 && points[i].t < t) i++;
	const a = points[i - 1];
	const b = points[i];
	const k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t || 1)));
	return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, spray: b.spray };
}

// How far (0–1) the nozzle has swept across word i after `elapsed` ms.
function wordProgress(i, elapsed) {
	return Math.min(1, Math.max(0, (elapsed - i * (WORD_MS + MOVE_MS)) / WORD_MS));
}

// ---------------------------------------------------------------------------
// Drawing (uses the context's current fillStyle)
// ---------------------------------------------------------------------------

// Two small drips running down from random letters.
function planDrips(lines, fontSize, rand = Math.random) {
	return Array.from({ length: 2 }, () => {
		const line = lines[Math.floor(rand() * lines.length)];
		const width = line.right - line.left;
		return {
			x: line.left + width * (0.15 + rand() * 0.7),
			y: line.y + fontSize * 0.25, // starts inside the letters so it looks attached
			length: fontSize * (0.15 + rand() * 0.25),
			width: 1.5 + rand()
		};
	});
}

// Draws the part of each drip between progress `from` and `to` (0–1), so a
// drip grows frame by frame without painting over itself.
function drawDrips(ctx, drips, from, to) {
	for (const drip of drips) {
		const top = drip.y + drip.length * from;
		const bottom = drip.y + drip.length * to;
		ctx.fillRect(drip.x - drip.width / 2, top, drip.width, bottom - top);
		if (to === 1) {
			// Round drop at the end
			ctx.beginPath();
			ctx.arc(drip.x, bottom, drip.width * 0.8, 0, Math.PI * 2);
			ctx.fill();
		}
	}
}

// ---------------------------------------------------------------------------
// Animation
// ---------------------------------------------------------------------------

// Sprays the menu words. Each link is revealed left→right behind the nozzle
// through its --reveal CSS variable, and the canvas gets the drips. `painter` (optional) is moved along with the nozzle. One
// requestAnimationFrame loop that stops by itself; afterwards the canvas is a
// static image. With reducedMotion the finished result is drawn at once.
// Returns a cancel function.
export function paintMenu({ canvas, card, links, painter, reducedMotion }) {
	const cardBox = card.getBoundingClientRect();
	const lines = links.map((link) => {
		const box = link.getBoundingClientRect();
		return {
			left: box.left - cardBox.left,
			right: box.right - cardBox.left,
			y: box.top - cardBox.top + box.height / 2
		};
	});
	const fontSize = parseFloat(getComputedStyle(links[0]).fontSize);

	// Canvas sized in device px so it's sharp on retina screens
	const dpr = Math.min(window.devicePixelRatio || 1, 2); // 2× is sharp enough and keeps it fast
	canvas.width = Math.ceil(cardBox.width * dpr);
	canvas.height = Math.ceil(cardBox.height * dpr);
	const ctx = canvas.getContext('2d');
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.fillStyle = '#fff';

	const path = getNozzlePath(lines);
	const drips = planDrips(lines, fontSize);

	if (reducedMotion) {
		drawDrips(ctx, drips, 0, 1);
		return () => {};
	}

	// Hide all words until the nozzle reaches them
	for (const link of links) link.style.setProperty('--reveal', '0%');

	let frame;
	let dripped = 0;
	spraySound(path.duration / 1000, 0.08);
	const start = performance.now();

	function tick(now) {
		const elapsed = Math.min(now - start, path.duration + DRIP_MS);

		// The word behind the nozzle: 140% pushes the speckled edge fully past the end
		links.forEach((link, i) => {
			link.style.setProperty('--reveal', `${wordProgress(i, elapsed) * 140}%`);
		});

		if (painter) {
			const nozzle = pointAt(path, Math.min(1, elapsed / path.duration));
			painter.style.transform = `translate(${nozzle.x}px, ${nozzle.y}px)`;
		}

		// Drips grow once the last word is done
		const drip = Math.min(1, Math.max(0, (elapsed - path.duration) / DRIP_MS));
		if (drip > dripped) {
			drawDrips(ctx, drips, dripped, drip);
			dripped = drip;
		}

		if (drip < 1) frame = requestAnimationFrame(tick);
		else reset();
	}

	// Back to the CSS default (fully visible)
	function reset() {
		for (const link of links) link.style.removeProperty('--reveal');
	}

	frame = requestAnimationFrame(tick);
	return () => {
		cancelAnimationFrame(frame);
		reset();
	};
}

// ---------------------------------------------------------------------------
// Spraying one big word (the active filter name on the Work grids)
// ---------------------------------------------------------------------------

const SPRAY_WORD_MS = 850; // the nozzle crossing the whole word
const SPRAY_DRIP_MS = 300; // drips growing afterwards

// Random number around 0 that follows a bell curve (most dots near the
// middle of the spray, fewer further out), like a real spray can
const gauss = () =>
	Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());

// Svelte action on a wrapper around the word: <div use:sprayWord><p>WORD</p></div>.
// The word is revealed behind a nozzle moving left→right (through its --reveal
// CSS variable, the same spray mask as the menu words), while a canvas around
// it gets the overspray: a cloud of fine dots in the word's colour following
// the nozzle, then two drips. The canvas sits next to the word, not in it, so
// the word's mask doesn't hide the overspray.
// Without JavaScript or with reduced motion the word just shows.
export function sprayWord(node) {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const word = node.firstElementChild;
	if (!word) return;

	const style = getComputedStyle(word);
	const fontSize = parseFloat(style.fontSize);
	const box = node.getBoundingClientRect();

	// One box per line of text (a long word can wrap on phones)
	const range = document.createRange();
	range.selectNodeContents(word);
	const pad = fontSize * 0.6; // room around the word for overspray and drips
	const lines = [...range.getClientRects()].map((rect) => ({
		left: rect.left - box.left + pad,
		right: rect.right - box.left + pad,
		y: rect.top - box.top + rect.height / 2 + pad
	}));
	if (!lines.length) return;

	// Canvas over the wrapper plus the padding, sharp on retina screens
	const canvas = document.createElement('canvas');
	const width = box.width + pad * 2;
	const height = box.height + pad * 2;
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	canvas.width = Math.ceil(width * dpr);
	canvas.height = Math.ceil(height * dpr);
	Object.assign(canvas.style, {
		position: 'absolute',
		left: `${-pad}px`,
		top: `${-pad}px`,
		width: `${width}px`,
		height: `${height}px`,
		pointerEvents: 'none'
	});
	canvas.setAttribute('aria-hidden', 'true');
	node.append(canvas);

	const ctx = canvas.getContext('2d');
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.fillStyle = style.color;

	const drips = planDrips(lines, fontSize);
	word.style.setProperty('--reveal', '0%');

	let frame;
	let sprayed = 0;
	let dripped = 0;
	spraySound(SPRAY_WORD_MS / 1000, 0.06);
	const start = performance.now();

	// How many dots per spray step. Set for the big desktop word (128px);
	// a smaller word covers less area, so it gets fewer dots, or the
	// overspray would bury the letters on phones
	const dots = Math.max(2, Math.round(26 * (fontSize / 128) ** 2));

	// Fine dots around the nozzle: most land on the letters, the rest is the
	// overspray that stays around them
	function spray(x, y) {
		for (let i = 0; i < dots; i++) {
			const size = 0.6 + Math.random() * 1.4;
			ctx.globalAlpha = 0.2 + Math.random() * 0.45;
			ctx.fillRect(x + gauss() * fontSize * 0.18, y + gauss() * fontSize * 0.32, size, size);
		}
		ctx.globalAlpha = 1;
	}

	function tick(now) {
		// The frame time can be a little before `start`, so keep it ≥ 0
		const elapsed = Math.max(0, Math.min(now - start, SPRAY_WORD_MS + SPRAY_DRIP_MS));
		const k = Math.min(1, elapsed / SPRAY_WORD_MS);

		word.style.setProperty('--reveal', `${k * 140}%`);

		// Spray along the path covered since the last frame, in small steps so
		// fast frames still leave an even trail. Lines are sprayed one after
		// the other, each getting an equal share of the time.
		const steps = Math.ceil((k - sprayed) * 120);
		for (let s = 1; s <= steps; s++) {
			const t = sprayed + ((k - sprayed) * s) / steps;
			const index = Math.min(lines.length - 1, Math.floor(t * lines.length));
			const line = lines[index];
			const local = t * lines.length - index;
			spray(line.left + (line.right - line.left) * local, line.y);
		}
		sprayed = k;

		// Drips run down once the word is done
		const drip = Math.min(1, Math.max(0, (elapsed - SPRAY_WORD_MS) / SPRAY_DRIP_MS));
		if (drip > dripped) {
			drawDrips(ctx, drips, dripped, drip);
			dripped = drip;
		}

		if (drip < 1) frame = requestAnimationFrame(tick);
		else word.style.removeProperty('--reveal');
	}

	frame = requestAnimationFrame(tick);
	return {
		destroy() {
			cancelAnimationFrame(frame);
			canvas.remove();
		}
	};
}
