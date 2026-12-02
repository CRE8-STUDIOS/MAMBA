// Create account (/admin/signup), for people an admin has invited on the
// Admins page. The database refuses every other email (see
// supabase/migrations/20261203130000_admin_signup.sql), so this page can be
// public without letting strangers in.

import { fail, redirect } from '@sveltejs/kit';
import { text } from '#lib/server/admin.js';

export const actions = {
	default: async ({ request, locals, url }) => {
		const form = await request.formData();
		const email = text(form, 'email').toLowerCase();
		const password = String(form.get('password') ?? '');
		const repeat = String(form.get('repeat') ?? '');

		if (password.length < 10) return fail(400, { email, error: 'Use at least 10 characters' });
		if (password !== repeat) return fail(400, { email, error: "The two passwords don't match" });

		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: { emailRedirectTo: `${url.origin}/admin/confirm` }
		});

		if (error) {
			// The database refusing an email that isn't invited comes back as a
			// general "database error"; sign-ups switched off in Supabase as
			// "signups not allowed"
			const message = /database error|not invited/i.test(error.message)
				? "This email isn't invited. Ask an admin to add it on the Admins page first."
				: /signups not allowed/i.test(error.message)
					? 'Creating accounts is switched off. Ask an admin to switch it on in Supabase.'
					: error.message;
			return fail(400, { email, error: message });
		}

		// Email confirmation off in Supabase: signed in straight away
		if (data.session) redirect(303, '/admin');

		// Otherwise Supabase sends a confirmation link (to /admin/confirm)
		return { sent: true };
	}
};
