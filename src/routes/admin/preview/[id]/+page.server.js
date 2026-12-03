// Admin preview of one project's detail page (/admin/preview/[id]): the real
// page, header and colours included, also while the project is still hidden.
// Shown inside the project editor, which reloads it after every save.

import { error } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/admin.js';
import { projectDetail } from '#lib/api.js';

export async function load({ locals, params }) {
	await requireAdmin(locals);

	// Signed in as admin, so drafts come through too (see the RLS in schema.sql)
	const { data: project, error: queryError } = await locals.supabase
		.from('projects')
		.select('*, project_images(*)')
		.eq('id', params.id)
		.order('sort_order', { referencedTable: 'project_images' })
		.maybeSingle();
	// A failed query is a real problem (e.g. a column the database doesn't
	// have yet): show that, instead of pretending the project doesn't exist
	if (queryError) error(500, queryError.message);
	if (!project) error(404, 'Project not found');

	return projectDetail(project);
}
