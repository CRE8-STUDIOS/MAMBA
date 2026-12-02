// Loads the profile fields the layout and home page need, once for the whole
// site: the menu character (Header, every page), the hero video + poster (home)
// and the backgrounds of the two panels on /work.
// Pages get this through their data prop, so home needs no load of its own.

import { getProfile } from '#lib/api.js';

export async function load() {
	return {
		profile: await getProfile(
			'hero_media_url, hero_poster_url, menu_character_url, work_modelling_cover_url, work_content_cover_url'
		)
	};
}
