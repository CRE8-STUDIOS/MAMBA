// Admin login: email + password through Supabase Auth. Already signed in as
// an admin? Then straight on to the admin. ?denied means the account isn't
// an admin (requireAdmin signed it out again).

import { fail, redirect } from '@sveltejs/kit';

export async function load({ locals, url }) {
	const user = await locals.getUser();
	if (user) {
		const { data: isAdmin } = await locals.supabase.rpc('is_admin');
		if (isAdmin) redirect(303, '/admin');
	}
	return { denied: url.searchParams.has('denied') };
}

export const actions = {
	login: async ({ request, locals }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		const { error } = await locals.supabase.auth.signInWithPassword({ email, password });
		// The same message for a wrong email and a wrong password, so the form
		// doesn't tell strangers which emails have an account
		if (error) return fail(400, { email, error: 'Wrong email or password' });

		redirect(303, '/admin');
	},

	logout: async ({ locals }) => {
		await locals.supabase.auth.signOut();
		redirect(303, '/admin/login');
	}
};
