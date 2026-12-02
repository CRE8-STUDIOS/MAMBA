// Admins page: who may use the admin. Adding an email invites that person:
// they can then make an account on /admin/signup. Removing takes the rights
// away (the account stays, but can't get into the admin any more). Your own
// email can't be removed, so you can't lock yourself out.

import { fail } from '@sveltejs/kit';
import { requireAdmin, done, text } from '#lib/server/admin.js';

export async function load({ locals }) {
	const { data } = await locals.supabase.from('admins').select('email').order('email');
	return { admins: (data ?? []).map((row) => row.email) };
}

export const actions = {
	add: async ({ request, locals }) => {
		await requireAdmin(locals);
		const email = text(await request.formData(), 'email').toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			return fail(400, { error: 'That is not an email address' });
		}

		const result = await locals.supabase.from('admins').insert({ email }).select('email');
		// Already on the list: not an error, nothing to do
		if (result.error?.code === '23505') return { message: `${email} is already an admin` };
		return done(result, `${email} added: they can now create an account`);
	},

	remove: async ({ request, locals }) => {
		const user = await requireAdmin(locals);
		const email = text(await request.formData(), 'email');
		if (email === user.email) return fail(400, { error: "You can't remove yourself" });

		return done(
			await locals.supabase.from('admins').delete().eq('email', email).select('email'),
			`${email} removed`
		);
	}
};
