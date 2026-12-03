// Admin → Work: the two photos of the /work choice page, and the projects of
// both sections (modelling, content creation): add, publish/hide, reorder,
// delete. Editing one project happens on /admin/work/[id].

import { fail, redirect } from '@sveltejs/kit';
import {
	requireAdmin,
	loadTexts,
	saveTexts,
	saveFields,
	removeFiles,
	reorder,
	nextOrder,
	slugify,
	uniqueSlug,
	done,
	text
} from '#lib/server/admin.js';

// The first type of each section, for new projects (same as the database rule)
const FIRST_TYPE = { modelling: 'brand', content_creation: 'brand' };

export async function load({ locals }) {
	const [{ data: profile }, { data: projects }, texts] = await Promise.all([
		locals.supabase
			.from('profile')
			.select('id, work_modelling_cover_url, work_content_cover_url')
			.limit(1)
			.single(),
		locals.supabase
			.from('projects')
			.select('id, title, category, type, is_published, cover_image_url')
			.order('sort_order'),
		loadTexts(locals, 'work')
	]);
	const all = projects ?? [];
	return {
		profile,
		texts,
		modelling: all.filter((p) => p.category === 'modelling'),
		content: all.filter((p) => p.category === 'content_creation')
	};
}

export const actions = {
	covers: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		return saveFields(locals, 'profile', form.get('id'), form, [
			{ column: 'work_modelling_cover_url', file: 'work' },
			{ column: 'work_content_cover_url', file: 'work' }
		]);
	},

	// A new project starts hidden (draft) and opens straight in the editor
	create: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const title = text(form, 'title');
		const category = text(form, 'category');
		if (!title) return fail(400, { error: 'Give the project a title' });
		if (!FIRST_TYPE[category]) return fail(400, { error: 'Unknown section' });

		const { data, error } = await locals.supabase
			.from('projects')
			.insert({
				title,
				category,
				type: FIRST_TYPE[category],
				slug: await uniqueSlug(locals, 'projects', slugify(title)),
				is_published: false,
				sort_order: await nextOrder(locals, 'projects', { category })
			})
			.select('id')
			.single();
		if (error) return fail(500, { error: error.message });
		redirect(303, `/admin/work/${data.id}`);
	},

	publish: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const on = form.get('publish') === 'true';
		return done(
			await locals.supabase
				.from('projects')
				.update({ is_published: on })
				.eq('id', form.get('id'))
				.select('id'),
			on ? 'Published: it’s on the site' : 'Hidden from the site'
		);
	},

	move: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const { data } = await locals.supabase
			.from('projects')
			.select('category')
			.eq('id', form.get('id'))
			.single();
		return reorder(locals, 'projects', form, { scope: { category: data?.category } });
	},

	// Deletes the project, its gallery (by the database) and all its files
	delete: async ({ request, locals }) => {
		await requireAdmin(locals);
		const id = (await request.formData()).get('id');
		const { data: images } = await locals.supabase
			.from('project_images')
			.select('image_url')
			.eq('project_id', id);
		const { data } = await locals.supabase
			.from('projects')
			.delete()
			.eq('id', id)
			.select('cover_image_url, hero_url, brand_logo_url');
		if (!data?.length) return fail(403, { error: 'Not deleted' });
		await removeFiles(locals, [
			data[0].cover_image_url,
			data[0].hero_url,
			data[0].brand_logo_url,
			...(images ?? []).map((image) => image.image_url)
		]);
		return { message: 'Project deleted' };
	},

	texts: async ({ request, locals }) => {
		await requireAdmin(locals);
		return saveTexts(locals, await request.formData(), 'work');
	}
};
