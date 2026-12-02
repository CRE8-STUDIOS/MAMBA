// Digitals: loads the profile and the digitals photos in parallel and shapes
// them for the page (measurement labels, bio paragraphs, links, four photos).
// Done here so the page components never touch Supabase.

import { getProfile, getDigitals, resized } from '#lib/api.js';

// Profile columns shown as measurements, in reading order (down each column)
const MEASUREMENTS = [
	['Height', 'height_cm', 'cm'],
	['Bust', 'bust_cm', 'cm'],
	['Waist', 'waist_cm', 'cm'],
	['Hips', 'hips_cm', 'cm'],
	['Top', 'top_size'],
	['Bottom', 'bottom_size'],
	['Shoes', 'shoe_size'],
	['Hair', 'hair'],
	['Eyes', 'eyes']
];

export async function load() {
	// '*' so a column that isn't in the database yet (intro_video_url) is just empty
	const [profile, digitals] = await Promise.all([getProfile(), getDigitals()]);
	const p = profile ?? {};

	// Only measurements that are filled in, e.g. "Height: 174 cm"
	const measurements = MEASUREMENTS.filter(
		([, column]) => p[column] != null && p[column] !== ''
	).map(([label, column, unit]) => ({ label, value: unit ? `${p[column]} ${unit}` : p[column] }));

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
			{ href: '/portfolio', label: 'Portfolio' },
			{ href: '/work', label: 'Work' },
			{ href: p.instagram_url, label: 'Instagram', external: true },
			{ href: p.tiktok_url, label: 'TikTok', external: true }
		].filter((link) => link.href)
	};
}
