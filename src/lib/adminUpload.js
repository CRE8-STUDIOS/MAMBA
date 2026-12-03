// Uploading photos and videos from the admin, straight from the browser to
// Supabase storage (much faster than through the website's server, which
// matters for big videos). Only used by admin components, so the public site
// never loads it. It uses the publishable key with the admin's login session:
// the storage rules only accept uploads from admins.
// Without JavaScript the forms send the files to the server instead
// (see fileValue/uploadedFiles in #lib/server/admin.js).

import { createBrowserClient } from '@supabase/ssr';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$app/env/public';

// Largest file in MB, unless a field allows more (the Digitals intro video)
const DEFAULT_MAX_MB = 50;

let client;
const supabase = () =>
	(client ??= createBrowserClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY));

// Photos are scaled down to `max` px on the longest side and saved as WebP
// (much smaller, same look). GIF/SVG and videos are uploaded as they are.
async function prepare(file, max) {
	if (!file.type.startsWith('image/') || /gif|svg/.test(file.type)) {
		return { blob: file, extension: null };
	}
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	const blob = await new Promise((resolve, reject) =>
		canvas.toBlob(
			(b) => (b ? resolve(b) : reject(new Error('Could not read photo'))),
			'image/webp',
			0.85
		)
	);
	return { blob, extension: 'webp' };
}

// A unique, readable path: folder/name-1733222333.ext
function pathFor(folder, fileName, extension) {
	const dot = fileName.lastIndexOf('.');
	const base =
		(dot > 0 ? fileName.slice(0, dot) : fileName)
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'file';
	const ext = extension ?? (dot > 0 ? fileName.slice(dot + 1).toLowerCase() : 'bin');
	return `${folder}/${base}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.${ext}`;
}

// Uploads one file → { url, path }. Throws with a readable message on failure.
// maxMB: the largest file allowed (Supabase's own limit must be at least this).
export async function uploadFile(
	file,
	{ folder, bucket = 'media', max = 2400, maxMB = DEFAULT_MAX_MB }
) {
	const { blob, extension } = await prepare(file, max);
	if (blob.size > maxMB * 1024 * 1024) {
		throw new Error(`${file.name}: file too large (max ${maxMB} MB)`);
	}

	const path = pathFor(folder, file.name, extension);
	const storage = supabase().storage.from(bucket);
	const { error } = await storage.upload(path, blob, { contentType: blob.type || file.type });
	if (error) throw new Error(`${file.name}: ${error.message}`);

	return { path, url: storage.getPublicUrl(path).data.publicUrl };
}
