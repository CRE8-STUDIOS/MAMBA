// Admin → Texts: every fixed word on the site (#lib/texts.js lists them with
// their built-in word). A filled-in field is saved in site_text; an emptied
// one is removed there, so the site goes back to the built-in word.

import { requireAdmin, done } from '#lib/server/admin.js';
import { TEXTS } from '#lib/texts.js';

export async function load({ locals }) {
	const { data } = await locals.supabase.from('site_text').select('key, value');
	return { saved: Object.fromEntries((data ?? []).map((row) => [row.key, row.value])) };
}

export const actions = {
	default: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();

		const filled = [];
		const emptied = [];
		for (const key of Object.keys(TEXTS)) {
			const value = String(form.get(key) ?? '').trim();
			(value ? filled : emptied).push(value ? { key, value } : key);
		}

		if (emptied.length) {
			const { error } = await locals.supabase.from('site_text').delete().in('key', emptied);
			if (error) return done({ data: null, error });
		}
		if (!filled.length) return { message: 'Saved ✓' };
		return done(await locals.supabase.from('site_text').upsert(filled).select('key'));
	}
};
