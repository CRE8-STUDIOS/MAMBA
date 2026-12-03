// Admin → Home: the home page video and its poster photo, and the character
// in the menu (shown on every page), which live on the profile row. Plus the
// words of the menu and the home page's title and description.

import { requireAdmin, saveFields, loadTexts, saveTexts } from '#lib/server/admin.js';

export async function load({ locals }) {
	const [{ data: profile }, texts] = await Promise.all([
		locals.supabase
			.from('profile')
			.select('id, hero_media_url, hero_poster_url, menu_character_url')
			.limit(1)
			.single(),
		loadTexts(locals, 'home')
	]);
	return { profile, texts };
}

export const actions = {
	save: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		return saveFields(locals, 'profile', form.get('id'), form, [
			{ column: 'hero_media_url', file: 'home' },
			{ column: 'hero_poster_url', file: 'home' },
			{ column: 'menu_character_url', file: 'menu' }
		]);
	},

	texts: async ({ request, locals }) => {
		await requireAdmin(locals);
		return saveTexts(locals, await request.formData(), 'home');
	}
};
