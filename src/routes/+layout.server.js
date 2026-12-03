// Loads the profile fields the layout and home page need, once for the whole
// site: the menu character (Header, every page), the hero video + poster (home)
// and the backgrounds of the two panels on /work, as resized photos. Also the
// words changed on the admin's Texts page, which every page and component
// reads through page.data.texts (with #lib/texts.js for the built-in words).
// Pages get this through their data prop, so home needs no load of its own.

import { getProfile, getSiteTexts, photo, resized } from '#lib/api.js';
import { isVideo } from '#lib/video.js';

// A /work panel background: a video plays as it is, a photo comes in several
// sizes (the panels are half the screen wide, full width on phones)
const panel = (url) => (isVideo(url) ? { video: url } : photo(url, [700, 1000, 1400, 2000]));

export async function load({ route }) {
	// The admin loads its own data (its preview of a project page looks like
	// the site, so that one gets the header's data too)
	if (route.id?.startsWith('/admin') && !route.id.startsWith('/admin/preview')) return {};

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
