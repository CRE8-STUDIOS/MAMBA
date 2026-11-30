// Geometry for the page curl in the Portfolio magazine, the way a real page
// folds when you pull its corner. Pure maths, no DOM.
//
// Coordinates are in page pixels with the spine at x = 0 and y going down:
// the right page covers x 0 to W, the left page x -W to 0, both y 0 to H.
// A page lies flat on one side ('right' or 'left') and its free bottom corner
// is pulled to point P. The fold is the line exactly between the corner's
// rest spot and P; everything beyond the fold flips over and shows the other
// side of the paper.

// Keeps the corner where paper attached at the spine can actually reach:
// no further from the bottom of the spine than the page width, and no further
// from the top of the spine than the page diagonal.
export function clampCorner(x, y, W, H) {
	let px = x;
	let py = Math.min(y, H);
	const reach = (ax, ay, max) => {
		const dx = px - ax;
		const dy = py - ay;
		const dist = Math.hypot(dx, dy);
		if (dist > max) {
			px = ax + (dx * max) / dist;
			py = ay + (dy * max) / dist;
		}
	};
	reach(0, H, W);
	reach(0, 0, Math.hypot(W, H));
	return { x: px, y: py };
}

// Cuts a polygon with a straight line and keeps the part where
// (point - m) . n is positive (keep = 1) or negative (keep = -1)
function cut(points, m, n, keep) {
	const side = (p) => keep * ((p.x - m.x) * n.x + (p.y - m.y) * n.y);
	const out = [];
	for (let i = 0; i < points.length; i++) {
		const a = points[i];
		const b = points[(i + 1) % points.length];
		const sa = side(a);
		const sb = side(b);
		if (sa >= 0) out.push(a);
		if (sa * sb < 0) {
			const t = sa / (sa - sb);
			out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
		}
	}
	return out;
}

// CSS clip path from points, shifted by dx. Fewer than 3 points hides everything.
const polygon = (points, dx = 0) =>
	points.length < 3
		? 'polygon(0 0, 0 0, 0 0)'
		: `polygon(${points.map((p) => `${(p.x - dx).toFixed(2)}px ${p.y.toFixed(2)}px`).join(', ')})`;

// Everything needed to draw a page whose corner is pulled to (x, y).
// Returns null when the corner is at rest (the page is simply flat).
//   flatClip:      what is left of the flat side, for the page lying there
//   flapTransform: CSS matrix that folds the other side of the page over
//   flapClip:      the part of that other side that shows on the flap
//   underClip:     the area the page has lifted off (the page below shows)
//   flapArea:      the flap on screen, for its shading
//   mid, angle:    a point on the fold and the direction into the lifted area
export function curl({ x, y, side, W, H }) {
	const restX = side === 'right' ? W : -W;
	const p = clampCorner(x, y, W, H);
	const dx = restX - p.x;
	const dy = H - p.y;
	const len = Math.hypot(dx, dy);
	if (len < 0.5) return null;

	// Fold line: through the middle of rest corner and P, at right angles to them.
	// n points from the fold into the part that lifts off.
	const m = { x: (restX + p.x) / 2, y: (H + p.y) / 2 };
	const n = { x: dx / len, y: dy / len };

	const left = side === 'right' ? 0 : -W;
	const page = [
		{ x: left, y: 0 },
		{ x: left + W, y: 0 },
		{ x: left + W, y: H },
		{ x: left, y: H }
	];
	const lifted = cut(page, m, n, 1);
	const flat = cut(page, m, n, -1);

	// Mirroring across the fold line
	const reflect = (q) => {
		const d = 2 * ((q.x - m.x) * n.x + (q.y - m.y) * n.y);
		return { x: q.x - d * n.x, y: q.y - d * n.y };
	};

	// The other side of the paper, drawn as a page at x 0 to W, is first turned
	// back to front (x becomes c - x, c = W on the right, 0 on the left, which
	// puts each spot behind its own front spot) and then mirrored across the fold.
	const c = side === 'right' ? W : 0;
	const r11 = 1 - 2 * n.x * n.x;
	const r12 = -2 * n.x * n.y;
	const r22 = 1 - 2 * n.y * n.y;
	const k = 2 * (m.x * n.x + m.y * n.y);
	const a = -r11;
	const b = -r12;
	const cc = r12;
	const d = r22;
	const e = r11 * c + k * n.x;
	const f = r12 * c + k * n.y;

	const flapLocal = lifted.map((q) => ({ x: c - q.x, y: q.y }));

	return {
		flatClip: polygon(flat, left),
		flapTransform: `matrix(${a}, ${b}, ${cc}, ${d}, ${e}, ${f})`,
		flapClip: polygon(flapLocal),
		underClip: polygon(lifted),
		flapArea: polygon(lifted.map(reflect)),
		mid: m,
		angle: (Math.atan2(n.y, n.x) * 180) / Math.PI,
		// How far the corner has come, 0 to 1, to fade shadows in from rest
		amount: Math.min(len / 60, 1)
	};
}
