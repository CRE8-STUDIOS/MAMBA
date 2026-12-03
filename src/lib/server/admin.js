// Shared helpers for the admin pages' server code (loads and form actions).
// In src/lib/server, so SvelteKit refuses to ever send this to the browser.

import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { TEXTS } from '#lib/texts.js';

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

// ---------------------------------------------------------------------------
// Files (photos and videos in the Supabase storage buckets)
// ---------------------------------------------------------------------------

const STORAGE = `${PUBLIC_SUPABASE_URL}/storage/v1/object/public/`;

// Biggest file the admin accepts (Supabase's limit for one upload)
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

// The public link of a file in a bucket, as the site stores and shows it
export const publicUrl = (bucket, path) => `${STORAGE}${bucket}/${path}`;

// A link that points to one of our buckets → { bucket, path }; other links
// (or nothing) → null, so files from elsewhere are never touched
function storageFile(url) {
	if (!url?.startsWith(STORAGE)) return null;
	const [bucket, ...rest] = url.slice(STORAGE.length).split('?')[0].split('/');
	return { bucket, path: decodeURIComponent(rest.join('/')) };
}

// True for a link to a video file, so the site can show <video> instead of <img>
export const isVideo = (url) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url ?? '');

// A unique, readable storage path: folder/name-1733222333.ext
export function storagePath(folder, fileName) {
	const dot = fileName.lastIndexOf('.');
	const extension = dot > 0 ? fileName.slice(dot + 1).toLowerCase() : 'bin';
	const base = slugify(dot > 0 ? fileName.slice(0, dot) : fileName) || 'file';
	return `${folder}/${base}-${Date.now().toString(36)}.${extension}`;
}

// Uploads a file that came with a form (the no-JavaScript route: with
// JavaScript the browser uploads it itself and only sends the link)
async function uploadOnServer(locals, file, bucket, folder) {
	if (file.size > MAX_FILE_SIZE) return { error: `${file.name}: file too large (max 50 MB)` };
	const path = storagePath(folder, file.name);
	const { error } = await locals.supabase.storage
		.from(bucket)
		.upload(path, file, { contentType: file.type });
	return error
		? { error: `${file.name}: ${error.message}` }
		: { path, url: publicUrl(bucket, path) };
}

// The new value of a photo/video field (MediaField): '' when "Remove" is
// ticked, an uploaded file (no JavaScript), or the link the field already
// holds (unchanged, or uploaded by the browser)
export async function fileValue(locals, form, name, folder, bucket = 'media') {
	if (form.get(`remove-${name}`)) return { value: '' };

	const file = form.get(`${name}-file`);
	if (file instanceof File && file.size) {
		const uploaded = await uploadOnServer(locals, file, bucket, folder);
		return 'error' in uploaded ? uploaded : { value: uploaded.url };
	}

	return { value: text(form, name) };
}

// All files of a MultiUpload: links the browser uploaded, plus files sent
// without JavaScript → { files: [{ url, path }], errors: [...] }
export async function uploadedFiles(locals, form, folder, bucket = 'media') {
	const files = form
		.getAll('uploaded')
		.map(String)
		.filter(Boolean)
		.map((url) => ({ url, path: storageFile(url)?.path ?? url }));
	const errors = [];

	for (const file of form.getAll('files')) {
		if (!(file instanceof File) || !file.size) continue;
		const uploaded = await uploadOnServer(locals, file, bucket, folder);
		if ('error' in uploaded) errors.push(uploaded.error);
		else files.push(uploaded);
	}
	return { files, errors };
}

// Deletes files from our buckets (links elsewhere and empty values are
// skipped). A failed delete only leaves an unused file behind, so it never
// stops a save.
export async function removeFiles(locals, urls) {
	const byBucket = {};
	for (const file of urls.map(storageFile).filter(Boolean)) {
		(byBucket[file.bucket] ??= []).push(file.path);
	}
	await Promise.all(
		Object.entries(byBucket).map(([bucket, paths]) =>
			locals.supabase.storage.from(bucket).remove(paths)
		)
	);
}

// ---------------------------------------------------------------------------
// Saving rows
// ---------------------------------------------------------------------------

// Saves the fields of one row from a form. `fields` lists the columns:
//   'name'                          → text ('' becomes null)
//   { column, number: true }        → a whole number (or null)
//   { column, checkbox: true }      → true/false
//   { column, file: 'folder' }      → a photo/video field (MediaField)
// `extra`: more columns to save, or a function that gets the new values
// (after uploads) and returns them. Photos/videos that were replaced or
// removed are deleted from storage.
export async function saveFields(locals, table, id, form, fields, extra = {}) {
	const values = {};
	const fileColumns = [];

	for (const field of fields) {
		const { column, number, checkbox, file, bucket } =
			typeof field === 'string' ? { column: field } : field;
		if (file) {
			const result = await fileValue(locals, form, column, file, bucket);
			if ('error' in result) return fail(400, { error: result.error });
			values[column] = result.value || null;
			fileColumns.push(column);
		} else if (checkbox) {
			values[column] = form.get(column) === 'on';
		} else if (number) {
			const value = text(form, column);
			values[column] = value === '' ? null : Math.round(Number(value));
			if (Number.isNaN(values[column])) return fail(400, { error: `${column}: not a number` });
		} else {
			values[column] = text(form, column) || null;
		}
	}

	Object.assign(values, typeof extra === 'function' ? extra(values) : extra);

	const { data: old } = fileColumns.length
		? await locals.supabase.from(table).select(fileColumns.join(',')).eq('id', id).single()
		: { data: null };

	const result = done(await locals.supabase.from(table).update(values).eq('id', id).select('id'));
	if ('status' in result) return result;

	// Old files that are no longer used
	const replaced = fileColumns.filter((c) => old?.[c] && old[c] !== values[c]).map((c) => old[c]);
	await removeFiles(locals, replaced);
	return result;
}

// Moves a row one place up or down in its list by renumbering sort_order.
// `scope` limits the list (e.g. { project_id }); `order` is the column.
export async function reorder(locals, table, form, { scope = {}, order = 'sort_order' } = {}) {
	let query = locals.supabase.from(table).select(`id, ${order}`).order(order).order('id');
	for (const [column, value] of Object.entries(scope)) query = query.eq(column, value);
	const { data: rows, error } = await query;
	if (error) return fail(500, { error: error.message });

	const from = rows.findIndex((row) => String(row.id) === form.get('id'));
	const to = from + (form.get('dir') === 'up' ? -1 : 1);
	if (from < 0 || to < 0 || to >= rows.length) return { message: 'Saved ✓' };

	rows.splice(to, 0, ...rows.splice(from, 1));
	const results = await Promise.all(
		rows
			.map((row, index) => ({ row, index }))
			.filter(({ row, index }) => row[order] !== index)
			.map(({ row, index }) =>
				locals.supabase
					.from(table)
					.update({ [order]: index })
					.eq('id', row.id)
					.select('id')
			)
	);
	return done(results.find((r) => r.error || !r.data?.length) ?? { data: [{}], error: null });
}

// The next sort_order at the end of a list
export async function nextOrder(locals, table, scope = {}, order = 'sort_order') {
	let query = locals.supabase.from(table).select(order);
	for (const [column, value] of Object.entries(scope)) query = query.eq(column, value);
	const { data } = await query.order(order, { ascending: false }).limit(1);
	return (data?.[0]?.[order] ?? -1) + 1;
}

// 'PUMA X Horati – Summer!' → 'puma-x-horati-summer'
export const slugify = (value) =>
	value
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

// A slug that is still free in `table`: base, base-2, base-3…
export async function uniqueSlug(locals, table, slug, except) {
	const base = slug || 'item';
	let query = locals.supabase.from(table).select('slug').like('slug', `${base}%`);
	if (except) query = query.neq('id', except);
	const taken = new Set((await query).data?.map((row) => row.slug));
	let free = base;
	for (let number = 2; taken.has(free); number++) free = `${base}-${number}`;
	return free;
}

// ---------------------------------------------------------------------------
// The fixed words of one page (site_text, see #lib/texts.js)
// ---------------------------------------------------------------------------

const keysOf = (page) =>
	Object.entries(TEXTS)
		.filter(([, text]) => text.page === page)
		.map(([key]) => key);

// The words saved for one page's editor → { key: word }
export async function loadTexts(locals, page) {
	const { data } = await locals.supabase
		.from('site_text')
		.select('key, value')
		.in('key', keysOf(page));
	return Object.fromEntries((data ?? []).map((row) => [row.key, row.value]));
}

// Saves the words of one page: a filled-in field is stored, an emptied one
// is removed so the site goes back to the built-in word
export async function saveTexts(locals, form, page) {
	const filled = [];
	const emptied = [];
	for (const key of keysOf(page)) {
		const value = text(form, key);
		if (value) filled.push({ key, value });
		else emptied.push(key);
	}

	if (emptied.length) {
		const { error } = await locals.supabase.from('site_text').delete().in('key', emptied);
		if (error) return fail(500, { error: error.message });
	}
	if (!filled.length) return { message: 'Saved ✓' };
	return done(await locals.supabase.from('site_text').upsert(filled).select('key'));
}
