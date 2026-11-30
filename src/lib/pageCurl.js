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

// Everything needed to draw a page whose corner is pulled to (x, y).
// Returns null when the corner is at rest (the page is simply flat).
// Only angles and positions come out, no cut out shapes: the page is shown
// through a rotated window whose edge is the fold, so a frame of the
// animation only moves layers and never draws the photos again.
//   mid:           a point on the fold line
//   angle:         direction from the fold into the part that lifts off
//   keepAngle:     direction from the fold into the part that stays (and the flap)
//   flapTransform: CSS matrix that folds the other side of the page over
//   flapRay:       where the light on the fold starts on the flap page, and its angle
//   amount:        0 to 1, how far the corner has come, to fade shading in from rest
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
	const deg = (vx, vy) => (Math.atan2(vy, vx) * 180) / Math.PI;

	// The other side of the paper, drawn as a page at x 0 to W, is first turned
	// back to front (x becomes c - x, c = W on the right, 0 on the left, which
	// puts each spot behind its own front spot) and then mirrored across the fold.
	const c = side === 'right' ? W : 0;
	const r11 = 1 - 2 * n.x * n.x;
	const r12 = -2 * n.x * n.y;
	const r22 = 1 - 2 * n.y * n.y;
	const k = 2 * (m.x * n.x + m.y * n.y);
	const matrix = [-r11, -r12, r12, r22, r11 * c + k * n.x, r12 * c + k * n.y];

	return {
		mid: m,
		angle: deg(n.x, n.y),
		keepAngle: deg(-n.x, -n.y),
		flapTransform: `matrix(${matrix.join(', ')})`,
		// On the flap page the fold sits at the mirrored spot and the light runs
		// away from it, into the flap
		flapRay: { x: c - m.x, y: m.y, angle: deg(-n.x, n.y) },
		amount: Math.min(len / 60, 1)
	};
}
