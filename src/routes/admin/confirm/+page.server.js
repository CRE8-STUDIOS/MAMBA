// Where the "confirm your account" email link lands (/admin/confirm). The
// link carries a one-time code (?code=…), or with a custom email template a
// token (?token_hash=…&type=signup). It signs you in and goes on to the admin;
// a used or expired link shows a message instead.

import { redirect } from '@sveltejs/kit';

export async function load({ locals, url }) {
	const code = url.searchParams.get('code');
	const tokenHash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type');

	let ok = false;
	if (code) {
		ok = !(await locals.supabase.auth.exchangeCodeForSession(code)).error;
	} else if (tokenHash && (type === 'signup' || type === 'email')) {
		ok = !(await locals.supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
	}

	if (ok) redirect(303, '/admin');
	return {};
}
