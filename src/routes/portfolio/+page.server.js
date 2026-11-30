// Portfolio: loads the newest published magazine issue and its pages (with
// public image URLs) on the server, so the Supabase client stays out of the browser.
// The page gets them as data.issue and data.pages, plus data.star for the
// spray star on the wall.

import { loadMagazine, magazineFileUrl, SPRAY_STAR_PATH } from '#lib/api.js';

export async function load() {
	return { ...(await loadMagazine()), star: magazineFileUrl(SPRAY_STAR_PATH) };
}
