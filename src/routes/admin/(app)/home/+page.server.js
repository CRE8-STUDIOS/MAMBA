// Admin → Home: the home page video and its poster photo, and the character
// in the menu (shown on every page). All three live on the profile row.

import { requireAdmin, saveFields } from '#lib/server/admin.js';

export async function load({ locals }) {
	const { data: profile } = await locals.supabase
		.from('profile')
		.select('id, hero_media_url, hero_poster_url, menu_character_url')
		.limit(1)
		.single();
	return { profile };
}

export const actions = {
	default: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		return saveFields(locals, 'profile', form.get('id'), form, [
			{ column: 'hero_media_url', file: 'home' },
			{ column: 'hero_poster_url', file: 'home' },
			{ column: 'menu_character_url', file: 'menu' }
		]);
	}
};
