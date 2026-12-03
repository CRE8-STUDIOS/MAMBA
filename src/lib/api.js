// Data functions the pages use to load content from Supabase, plus the
// project URL helper. Failed requests are logged and return an empty value
// ([] or null), so a page shows an empty section instead of crashing.

import { error } from '@sveltejs/kit';
import { supabase } from './supabase.js';
import { isVideo } from './video.js';

// Allowed project types per category (same as the CHECK constraint in supabase/schema.sql)
const PROJECT_TYPES = {
	modelling: ['brand', 'campaign', 'runway', 'magazine'],
	content_creation: ['brand', 'concept']
};

// Route folder per category — the only place project URLs are defined
const CATEGORY_PATHS = {
	modelling: '/work/modelling',
	content_creation: '/work/content-creation'
};

function projectUrl(project) {
	return `${CATEGORY_PATHS[project.category]}/${project.slug}`;
}

// Runs a query and turns any error into the fallback value, so the functions
// below don't each need their own try/catch.
async function request(name, query, fallback) {
	try {
		const { data, error: queryError } = await query;
		if (queryError) throw queryError;
		return data ?? fallback;
	} catch (err) {
		console.error(`[api] ${name} failed:`, err.message ?? err);
		return fallback;
	}
}

// Pass only the columns a page needs; defaults to all of them.
export function getProfile(columns = '*') {
	return request(
		'getProfile',
		supabase.from('profile').select(columns).limit(1).maybeSingle(),
		null
	);
}

// The words the admin changed on the Texts page, as { key: word }. Keys that
// aren't here use their built-in word (see #lib/texts.js).
export async function getSiteTexts() {
	const rows = await request(
		'getSiteTexts',
		supabase.from('site_text').select('key, value').neq('value', ''),
		[]
	);
	return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export function getDigitals() {
	return request(
		'getDigitals',
		supabase.from('digitals').select('id, image_url, alt_text').order('sort_order'),
		[]
	);
}

// Smaller photos: Supabase resizes a stored photo on the fly and sends it as
// WebP when the browser can show it (about a third of the size). Takes a
// public storage URL and the width it is shown at; other URLs stay as they are.
// resize=contain scales the whole photo down: without it Supabase keeps the
// original height and crops a narrow strip out of the middle.
export function resized(url, width, quality = 75) {
	if (!url || !url.includes('/storage/v1/object/public/')) return url;
	const base = url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/');
	return `${base}${base.includes('?') ? '&' : '?'}width=${width}&resize=contain&quality=${quality}`;
}

// A photo in a few widths for srcset, so each screen downloads the smallest
// one that is still sharp there (a phone on bad wifi gets a small file).
// `src` is a middle size for browsers without srcset. URLs that aren't in
// Supabase storage come back as they are; no URL gives null.
export function photo(url, widths) {
	if (!url) return null;
	if (!url.includes('/storage/v1/object/public/')) return { src: url };
	return {
		src: resized(url, widths[Math.floor(widths.length / 2)]),
		srcset: widths.map((width) => `${resized(url, width)} ${width}w`).join(', ')
	};
}

// Public URL of a file in the magazine bucket. Only builds the link, so it
// works (and costs nothing) even before the file is uploaded.
function magazineFileUrl(path) {
	return supabase.storage.from('magazine').getPublicUrl(path).data.publicUrl;
}

// Newest published issue with its pages in reading order, for the Portfolio
// page. Each image_path becomes a public URL here, so the page gets plain
// links and the Supabase client stays on the server. RLS already hides drafts
// from visitors; the is_published filter keeps them hidden when signed in too.
/** @returns {Promise<{ issue: import('#lib/types.js').MagazineIssue | null, pages: import('#lib/types.js').MagazinePage[] }>} */
export async function loadMagazine() {
	const row = await request(
		'loadMagazine',
		supabase
			.from('magazine_issues')
			.select(
				'id, slug, masthead, is_published, created_at, magazine_pages(id, position, image_path, alt, credit, focus_x, focus_y)'
			)
			.eq('is_published', true)
			.order('created_at', { ascending: false })
			.order('position', { referencedTable: 'magazine_pages' })
			.limit(1)
			.maybeSingle(),
		null
	);

	// No published issue yet: the page shows its empty state
	if (!row) return { issue: null, pages: [] };

	// Split the pages off the issue and swap each storage path for its URL
	const { magazine_pages: rows = [], ...issue } = row;
	const pages = rows.map(({ image_path, ...page }) => ({
		...page,
		// Pages are shown up to about 700px wide, so 1400px stays sharp on retina
		src: resized(magazineFileUrl(image_path), 1400)
	}));

	return { issue, pages };
}

// Published projects for a grid. The extra is_published filter keeps drafts
// hidden even for a signed-in user (RLS already hides them from visitors).
function getProjects({ category, type } = {}) {
	let query = supabase
		.from('projects')
		.select('id, slug, title, category, type, brand_name, cover_image_url')
		.eq('is_published', true)
		.order('sort_order');
	if (category) query = query.eq('category', category);
	if (type) query = query.eq('type', type);
	return request('getProjects', query, []);
}

// One published project with its gallery (sorted). Filtering on category too
// means /work/modelling/cold-culture is a 404, not the content creation project.
// Selects every column on purpose, so hero_url, hero_type and each image's
// media_type come through for the detail page without listing them here.
function getProjectBySlug(slug, category) {
	return request(
		'getProjectBySlug',
		supabase
			.from('projects')
			.select('*, project_images(*)')
			.eq('slug', slug)
			.eq('category', category)
			.eq('is_published', true)
			.order('sort_order', { referencedTable: 'project_images' })
			.maybeSingle(),
		null
	);
}

// Shared load for both grid pages: reads ?type=… (unknown types mean "all").
// Each project gets its url here, so the page doesn't import this file and the
// Supabase client stays out of the browser bundle.
export async function loadProjectGrid(category, url) {
	const types = PROJECT_TYPES[category];
	const param = url.searchParams.get('type');
	const type = types.includes(param) ? param : null;
	const projects = await getProjects({ category, type });
	return {
		types,
		type,
		// Cards are at most about 700px wide (half the page), so 1400px is
		// enough for retina screens
		projects: projects.map((p) => ({
			...p,
			url: projectUrl(p),
			// The cover can be a video (campaigns): that plays as it is
			cover: isVideo(p.cover_image_url)
				? { video: p.cover_image_url }
				: photo(p.cover_image_url, [500, 800, 1100, 1400])
		}))
	};
}

// Shared load for both detail pages: 404 when the slug isn't found in this
// category. Besides the project (the header reads its brand) it hands the page
// the hero and the blocks ready to show: photos in several sizes, videos as
// they are (a video can't be resized), texts as paragraphs.
export async function loadProjectDetail(category, slug) {
	const project = await getProjectBySlug(slug, category);
	if (!project) error(404, 'Project not found');
	return projectDetail(project);
}

// A project row (with its project_images, in order) shaped for ProjectDetail.
// Also used by the admin's preview, which loads drafts too.
export function projectDetail(project) {
	// The top: its own photo/video, else the cover (which may be a video too).
	// A video gets the cover as poster when the cover is a photo.
	const top = project.hero_url || project.cover_image_url;
	const poster = isVideo(project.cover_image_url) ? null : resized(project.cover_image_url, 1600);
	const hero = isVideo(top)
		? { video: top, poster, sound: project.hero_sound }
		: photo(top, [800, 1280, 1920, 2560]);

	// Full-width photos fill the screen, half-width ones half of it
	const blocks = project.project_images
		.map((item) => {
			const base = { id: item.id, full: item.size === 'full' };
			if (item.media_type === 'text') {
				const paragraphs = (item.body ?? '')
					.split(/\n\s*\n/)
					.map((text) => text.trim())
					.filter(Boolean);
				return paragraphs.length ? { ...base, paragraphs } : null;
			}
			if (item.media_type === 'video') {
				return { ...base, video: item.image_url, alt: item.alt_text, sound: item.has_sound };
			}
			const widths = base.full ? [800, 1280, 1920, 2560] : [600, 1000, 1400, 2000];
			// No description = decorative (alt=""), never a missing alt
			return { ...base, alt: item.alt_text ?? '', ...photo(item.image_url, widths) };
		})
		.filter(Boolean);

	return { project, hero, blocks };
}
