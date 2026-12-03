// "Forgot password": Supabase emails a link to /admin/reset, where a new
// password can be chosen. The answer is always the same, whether the email
// has an account or not, so the page doesn't tell strangers who is an admin.
// The link must be opened in the same browser: the login code it carries is
// checked against a cookie set here.

import { fail } from '@sveltejs/kit';
import { text } from '#lib/server/admin.js';

export const actions = {
	default: async ({ request, locals, url }) => {
		const email = text(await request.formData(), 'email');
		if (!email) return fail(400, { error: 'Fill in your email' });

		const { error } = await locals.supabase.auth.resetPasswordForEmail(email, {
			redirectTo: `${url.origin}/admin/reset`
		});
		// Only a problem on our side (e.g. too many emails sent) is shown
		if (error?.status === 429) {
			return fail(429, { email, error: 'Too many requests, try again in a while' });
		}

		return { sent: true };
	}
};
