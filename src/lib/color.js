// Colour helpers for pages that take their colours from the database, like
// the project detail page (projects.theme_color).

// True for a "#rrggbb" colour, the only format the database allows
export const isHex = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

// True when white text reads better on this colour than black. Uses the
// relative luminance from the WCAG contrast formula: each channel is turned
// back into linear light, then weighted by how bright the eye sees it (green
// most, blue least). Below 0.18 is the point where white gets more contrast.
export function isDark(hex) {
	const [r, g, b] = [1, 3, 5].map((start) => {
		const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
		return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18;
}
