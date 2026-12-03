// Server hook: runs before every request. Only /admin pages need to know who
// is signed in, so only they get a Supabase client with the admin's login
// session (kept in cookies). Public pages skip all of this and stay as fast
// as before. Uses the publishable key: what an admin may do is decided by the
// database rules (supabase/migrations/20261203120000_admin.sql), not by a key.

import { createServerClient } from '@supabase/ssr';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$app/env/public';

export async function handle({ event, resolve }) {
	if (!event.url.pathname.startsWith('/admin')) return resolve(event);

	event.locals.supabase = createServerClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (cookies) => {
				try {
					cookies.forEach(({ name, value, options }) =>
						event.cookies.set(name, value, { ...options, path: '/' })
					);
				} catch {
					// A session refresh that finishes after the response was sent: the
					// next request stores it. Uncaught, this error would crash the server.
				}
			}
		}
	});

	// The signed-in user, checked with Supabase (not just read from the cookie)
	event.locals.getUser = async () => {
		const { data } = await event.locals.supabase.auth.getUser();
		return data.user;
	};

	// Admin pages are private: never cached, never in search results
	event.setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });

	return resolve(event, {
		filterSerializedResponseHeaders: (name) =>
			name === 'content-range' || name === 'x-supabase-api-version'
	});
}
