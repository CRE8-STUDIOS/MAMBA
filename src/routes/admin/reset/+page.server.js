// Choosing a new password (/admin/reset), reached from the email link.
// The link signs you in for this one purpose: it carries a one-time code
// (?code=…), or with a custom email template a token (?token_hash=…&type=recovery).
// After that the form sets the new password and goes on to the admin.

import { fail, redirect } from '@sveltejs/kit';

export async function load({ locals, url }) {
	const code = url.searchParams.get('code');
	const tokenHash = url.searchParams.get('token_hash');

	if (code) {
		const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
		// Clean URL afterwards, so a refresh doesn't try the used code again
		if (!error) redirect(303, '/admin/reset');
	} else if (tokenHash && url.searchParams.get('type') === 'recovery') {
		const { error } = await locals.supabase.auth.verifyOtp({
			type: 'recovery',
			token_hash: tokenHash
		});
		if (!error) redirect(303, '/admin/reset');
	}

	// Signed in by the link? Then the form shows; otherwise the link was used,
	// expired or opened in another browser
	return { ready: !!(await locals.getUser()) };
}

export const actions = {
	default: async ({ request, locals }) => {
		if (!(await locals.getUser())) {
			return fail(401, { error: 'This link has expired. Ask for a new one.' });
		}

		const form = await request.formData();
		const password = String(form.get('password') ?? '');
		const repeat = String(form.get('repeat') ?? '');

		if (password.length < 10) return fail(400, { error: 'Use at least 10 characters' });
		if (password !== repeat) return fail(400, { error: "The two passwords don't match" });

		const { error } = await locals.supabase.auth.updateUser({ password });
		if (error) return fail(400, { error: error.message });

		redirect(303, '/admin');
	}
};
