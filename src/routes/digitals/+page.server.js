// Digitals: loads the profile and the digitals photos in parallel and shapes
// them for the page (measurement labels, bio paragraphs, links, four photos).
// Done here so the page components never touch Supabase.

import { getProfile, getDigitals, resized } from '#lib/api.js';
import { t } from '#lib/texts.js';

// Profile columns shown as measurements, in reading order (down each column),
// with the key of their label on the admin's Texts page
const MEASUREMENTS = [
	['digitals.height', 'height_cm', 'cm'],
	['digitals.bust', 'bust_cm', 'cm'],
	['digitals.waist', 'waist_cm', 'cm'],
	['digitals.hips', 'hips_cm', 'cm'],
	['digitals.top', 'top_size'],
	['digitals.bottom', 'bottom_size'],
	['digitals.shoes', 'shoe_size'],
	['digitals.hair', 'hair'],
	['digitals.eyes', 'eyes']
];

export async function load({ parent }) {
	// '*' so a column that isn't in the database yet (intro_video_url) is just
	// empty. The texts come from the layout; all three are fetched side by side.
	const [profile, digitals, { texts }] = await Promise.all([getProfile(), getDigitals(), parent()]);
	const p = profile ?? {};

	// Only measurements that are filled in, e.g. "Height: 174 cm"
	const measurements = MEASUREMENTS.filter(
		([, column]) => p[column] != null && p[column] !== ''
	).map(([key, column, unit]) => ({
		label: t(texts, key),
		value: unit ? `${p[column]} ${unit}` : p[column]
	}));

	// Always four tiles; missing photos become grey placeholders
	const photos = digitals
		.slice(0, 4)
		.map((d) => ({ src: resized(d.image_url, 1200), alt: d.alt_text }));
	while (photos.length < 4) photos.push({ src: null, alt: null });

	return {
		name: p.name ?? 'Mamba',
		portrait: resized(p.headshot_url, 1200) ?? null,
		video: p.intro_video_url ?? null,
		// A blank line in the bio starts a new paragraph
		intro: (p.bio ?? '').split(/\n\s*\n/).filter(Boolean),
		measurements,
		photos,
		// Social links only when they're filled in
		links: [
			{ href: '/portfolio', label: t(texts, 'digitals.link_portfolio') },
			{ href: '/work', label: t(texts, 'digitals.link_work') },
			{ href: p.instagram_url, label: t(texts, 'digitals.link_instagram'), external: true },
			{ href: p.tiktok_url, label: t(texts, 'digitals.link_tiktok'), external: true }
		].filter((link) => link.href)
	};
}
