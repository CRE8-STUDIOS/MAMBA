// Shared helpers for the admin pages' server code (loads and form actions).
// In src/lib/server, so SvelteKit refuses to ever send this to the browser.

import { fail, redirect } from '@sveltejs/kit';

// Lets only signed-in admins through; everyone else goes to the login page.
// Used by the admin layout and by every admin form action (actions run
// without the layout's load, so they must check for themselves).
export async function requireAdmin(locals) {
	const user = await locals.getUser();
	if (!user) redirect(303, '/admin/login');

	const { data: isAdmin } = await locals.supabase.rpc('is_admin');
	if (!isAdmin) {
		await locals.supabase.auth.signOut();
		redirect(303, '/admin/login?denied');
	}

	return user;
}

// Turns a database write into the form's answer ("Saved ✓" or the error).
// When the database rules block a write, Supabase gives no error, just zero
// changed rows, so every write must end with .select() for this to see it.
export function done({ data, error }, message = 'Saved ✓') {
	if (error) return fail(500, { error: error.message });
	if (!data?.length) return fail(403, { error: 'Not saved' });
	return { message };
}

// A trimmed text field from a form ('' when it's missing)
export const text = (form, key) => String(form.get(key) ?? '').trim();
