// Admin preview of one project's detail page (/admin/preview/[id]): the real
// page, header and colours included, also while the project is still hidden.
// Shown inside the project editor, which reloads it after every save.

import { error } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin.js';
import { projectDetail } from '#lib/api.js';

export async function load({ locals, params }) {
	await requireAdmin(locals);

	// Signed in as admin, so drafts come through too (see the RLS in schema.sql)
	const { data: project } = await locals.supabase
		.from('projects')
		.select('*, project_images(*)')
		.eq('id', params.id)
		.order('sort_order', { referencedTable: 'project_images' })
		.maybeSingle();
	if (!project) error(404, 'Project not found');

	return projectDetail(project);
}
