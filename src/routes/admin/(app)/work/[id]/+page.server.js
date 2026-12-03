// Admin → one project (/admin/work/[id]): all its fields and the blocks its
// page is built from (photos, videos and texts, half or full width).

import { error, fail } from '@sveltejs/kit';
import {
	requireAdmin,
	saveFields,
	uploadedFiles,
	removeFiles,
	reorder,
	nextOrder,
	slugify,
	uniqueSlug,
	isVideo,
	done,
	text
} from '#lib/server/admin.js';

// Allowed types per section (same as the database rule in schema.sql)
const TYPES = {
	modelling: ['brand', 'campaign', 'runway', 'magazine'],
	content_creation: ['brand', 'concept']
};

export async function load({ locals, params }) {
	const { data: project, error: queryError } = await locals.supabase
		.from('projects')
		.select(
			'*, project_images(id, image_url, alt_text, media_type, body, size, has_sound, sort_order)'
		)
		.eq('id', params.id)
		.order('sort_order', { referencedTable: 'project_images' })
		.maybeSingle();
	// A failed query is a real problem (e.g. a column the database doesn't
	// have yet): show that, instead of pretending the project doesn't exist
	if (queryError) error(500, queryError.message);
	if (!project) error(404, 'Project not found');
	return { project, types: TYPES[project.category] };
}

export const actions = {
	save: async ({ request, locals, params }) => {
		await requireAdmin(locals);
		const form = await request.formData();

		const title = text(form, 'title');
		if (!title) return fail(400, { error: 'The title can’t be empty' });

		const { data: current } = await locals.supabase
			.from('projects')
			.select('category')
			.eq('id', params.id)
			.single();
		const type = text(form, 'type');
		if (!TYPES[current?.category]?.includes(type)) return fail(400, { error: 'Pick a type' });

		const color = text(form, 'theme_color');
		if (!/^#[0-9a-f]{6}$/i.test(color)) return fail(400, { error: 'Pick a colour' });

		// The link name: what was typed, else made from the title; never taken twice
		const slug = await uniqueSlug(
			locals,
			'projects',
			slugify(text(form, 'slug') || title),
			params.id
		);

		const folder = `projects/${params.id}`;
		return saveFields(
			locals,
			'projects',
			params.id,
			form,
			[
				'brand_name',
				{ column: 'brand_logo_url', file: folder },
				{ column: 'cover_image_url', file: folder },
				{ column: 'hero_url', file: folder },
				{ column: 'is_published', checkbox: true },
				// Only in the form when the top is a video; otherwise it's off
				{ column: 'hero_sound', checkbox: true }
			],
			// The hero is a video or a photo depending on the (new) file
			(values) => ({
				title,
				slug,
				type,
				theme_color: color,
				hero_type: isVideo(values.hero_url) ? 'video' : 'image'
			})
		);
	},

	// New photos/videos, added at the end as half-width blocks
	add: async ({ request, locals, params }) => {
		await requireAdmin(locals);
		const { files, errors } = await uploadedFiles(
			locals,
			await request.formData(),
			`projects/${params.id}`
		);
		if (!files.length) return fail(400, { error: errors[0] ?? 'Choose one or more files' });

		const start = await nextOrder(locals, 'project_images', { project_id: params.id });
		const result = done(
			await locals.supabase
				.from('project_images')
				.insert(
					files.map((file, i) => ({
						project_id: params.id,
						image_url: file.url,
						media_type: isVideo(file.url) ? 'video' : 'image',
						sort_order: start + i
					}))
				)
				.select('id'),
			`${files.length} added to the page`
		);
		return errors.length && !('status' in result)
			? fail(400, { error: errors.join(', ') })
			: result;
	},

	// An empty text block at the end, to type in
	addText: async ({ locals, params }) => {
		await requireAdmin(locals);
		const start = await nextOrder(locals, 'project_images', { project_id: params.id });
		return done(
			await locals.supabase
				.from('project_images')
				.insert({ project_id: params.id, media_type: 'text', body: '', sort_order: start })
				.select('id'),
			'Text block added at the bottom'
		);
	},

	// One block: its width and its text (a text block) or description (a
	// photo/video, for screen readers)
	block: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const values = { size: form.get('size') === 'full' ? 'full' : 'half' };
		if (form.has('body')) values.body = String(form.get('body')).trim();
		else values.alt_text = text(form, 'alt_text');
		if (form.has('video')) values.has_sound = form.has('has_sound');
		return done(
			await locals.supabase
				.from('project_images')
				.update(values)
				.eq('id', form.get('id'))
				.select('id')
		);
	},

	move: async ({ request, locals, params }) => {
		await requireAdmin(locals);
		return reorder(locals, 'project_images', await request.formData(), {
			scope: { project_id: params.id }
		});
	},

	delete: async ({ request, locals }) => {
		await requireAdmin(locals);
		const id = (await request.formData()).get('id');
		const { data } = await locals.supabase
			.from('project_images')
			.delete()
			.eq('id', id)
			.select('image_url');
		if (!data?.length) return fail(403, { error: 'Not deleted' });
		await removeFiles(locals, [data[0].image_url]);
		return { message: 'Block removed' };
	}
};
