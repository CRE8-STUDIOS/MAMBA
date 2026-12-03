// Every admin page sits in this (app) group, so this check runs for all of
// them: not signed in as an admin → off to the login page.

import { requireAdmin } from '#lib/server/admin.js';

export async function load({ locals }) {
	const user = await requireAdmin(locals);
	return { email: user.email };
}
