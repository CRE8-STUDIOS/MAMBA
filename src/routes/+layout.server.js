// Loads the profile fields the layout and home page need, once for the whole
// site: the menu character (Header, every page), the hero video + poster (home)
// and the backgrounds of the two panels on /work, as resized photos.
// Pages get this through their data prop, so home needs no load of its own.

import { getProfile, photo, resized } from '#lib/api.js';

export async function load({ route }) {
	// The admin loads its own data
	if (route.id?.startsWith('/admin')) return {};

	const profile = await getProfile(
		'hero_media_url, hero_poster_url, menu_character_url, work_modelling_cover_url, work_content_cover_url'
	);
	return {
		profile: profile && {
			...profile,
			// The home poster fills the screen: 1920px is sharp on most screens
			hero_poster_url: resized(profile.hero_poster_url, 1920)
		},
		// The /work panels are half the screen wide (full width on phones)
		workCovers: {
			modelling: photo(profile?.work_modelling_cover_url, [700, 1000, 1400, 2000]),
			content: photo(profile?.work_content_cover_url, [700, 1000, 1400, 2000])
		}
	};
}
