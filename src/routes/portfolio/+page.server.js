// Portfolio: loads the newest published magazine issue and its pages (with
// public image URLs) on the server, so the Supabase client stays out of the browser.
// The page gets them as data.issue and data.pages.

import { loadMagazine } from '#lib/api.js';

export const load = () => loadMagazine();
