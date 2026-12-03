// Loads the profile fields the layout and home page need, once for the whole
// site: the menu character (Header, every page), the hero video + poster (home)
// and the backgrounds of the two panels on /work, as resized photos. Also the
// texts changed in the admin, which every page and component reads through
// page.data.texts (with #lib/texts.js for the built-in ones).
// Pages get this through their data prop, so home needs no load of its own.
// It also sets how long public pages may be cached (see below).

import { getProfile, getSiteTexts, photo, resized } from '#lib/api.js';
import { isVideo } from '#lib/video.js';

// A /work panel background: a video plays as it is, a photo comes in several
// sizes (the panels are half the screen wide, full width on phones)
const panel = (url) => (isVideo(url) ? { video: url } : photo(url, [700, 1000, 1400, 2000]));

export async function load({ route, setHeaders }) {
	const isAdmin = route.id?.startsWith('/admin');

	// The admin loads its own data (its preview of a project page looks like
	// the site, so that one gets the header's data too)
	if (isAdmin && !route.id.startsWith('/admin/preview')) return {};

	// Public pages: Netlify's CDN keeps a copy for 60 seconds and, after that,
	// serves the old copy while it fetches a new one in the background. So
	// pages come back fast, and a change in the admin shows within a minute.
	// Browsers always ask again (max-age=0). The admin is never cached (see
	// hooks.server.js, which already set its header).
	if (!isAdmin) {
		setHeaders({
			'cache-control': 'public, max-age=0, must-revalidate',
			'netlify-cdn-cache-control': 'public, s-maxage=60, stale-while-revalidate=604800'
		});
	}

	const [profile, texts] = await Promise.all([
		getProfile(
			'hero_media_url, hero_poster_url, menu_character_url, work_modelling_cover_url, work_content_cover_url'
		),
		getSiteTexts()
	]);
	return {
		texts,
		profile: profile && {
			...profile,
			// The home poster fills the screen: 1920px is sharp on most screens
			hero_poster_url: resized(profile.hero_poster_url, 1920)
		},
		workCovers: {
			modelling: panel(profile?.work_modelling_cover_url),
			content: panel(profile?.work_content_cover_url)
		}
	};
}
