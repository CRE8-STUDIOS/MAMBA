// Admin → Portfolio: the magazine (the newest issue, published or not): its
// cover texts and its pages. Pages live in the "magazine" storage bucket and
// the database keeps their path (not a full link), like the site expects.

import { fail } from '@sveltejs/kit';
import {
	requireAdmin,
	loadTexts,
	saveTexts,
	uploadedFiles,
	removeFiles,
	publicUrl,
	done,
	text
} from '#lib/server/admin.js';

// The issue being edited: the newest one
async function currentIssue(locals) {
	const { data } = await locals.supabase
		.from('magazine_issues')
		.select('*')
		.order('created_at', { ascending: false })
		.limit(1)
		.maybeSingle();
	return data;
}

export async function load({ locals }) {
	const [issue, texts] = await Promise.all([currentIssue(locals), loadTexts(locals, 'portfolio')]);
	if (!issue) return { issue: null, pages: [], texts };
	const { data: pages } = await locals.supabase
		.from('magazine_pages')
		.select('id, position, image_path, alt, credit, focus_x, focus_y')
		.eq('issue_id', issue.id)
		.order('position');
	return {
		issue,
		texts,
		pages: (pages ?? []).map((page) => ({ ...page, url: publicUrl('magazine', page.image_path) }))
	};
}

// A page's position number (1, 2, 3…); pages must each have their own
const positions = async (locals, issueId) =>
	(
		await locals.supabase
			.from('magazine_pages')
			.select('id, position')
			.eq('issue_id', issueId)
			.order('position')
	).data ?? [];

export const actions = {
	// The first issue, when there is none yet (starts hidden)
	createIssue: async ({ locals }) => {
		await requireAdmin(locals);
		return done(
			await locals.supabase
				.from('magazine_issues')
				.insert({ slug: 'issue-01', issue_label: 'Issue 01', is_published: false })
				.select('id'),
			'Magazine created'
		);
	},

	issue: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const issueLabel = text(form, 'issue_label');
		if (!issueLabel) return fail(400, { error: 'The issue text can’t be empty' });
		return done(
			await locals.supabase
				.from('magazine_issues')
				.update({
					masthead: text(form, 'masthead') || 'MAMBA',
					issue_label: issueLabel,
					season_label: text(form, 'season_label') || null,
					is_published: form.get('is_published') === 'on'
				})
				.eq('id', form.get('id'))
				.select('id')
		);
	},

	// New pages at the end, in the order they were chosen
	add: async ({ request, locals }) => {
		await requireAdmin(locals);
		const issue = await currentIssue(locals);
		if (!issue) return fail(400, { error: 'Create the magazine first' });

		const { files, errors } = await uploadedFiles(
			locals,
			await request.formData(),
			issue.slug,
			'magazine'
		);
		if (!files.length) return fail(400, { error: errors[0] ?? 'Choose one or more photos' });

		const existing = await positions(locals, issue.id);
		const start = (existing.at(-1)?.position ?? 0) + 1;
		const result = done(
			await locals.supabase
				.from('magazine_pages')
				.insert(
					files.map((file, i) => ({
						issue_id: issue.id,
						position: start + i,
						image_path: file.path
					}))
				)
				.select('id'),
			`${files.length} page${files.length > 1 ? 's' : ''} added`
		);
		return errors.length && !('status' in result)
			? fail(400, { error: errors.join(', ') })
			: result;
	},

	page: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const focus = (key) => Math.min(100, Math.max(0, Math.round(Number(text(form, key)) || 50)));
		return done(
			await locals.supabase
				.from('magazine_pages')
				.update({
					alt: text(form, 'alt'),
					credit: text(form, 'credit') || null,
					focus_x: focus('focus_x'),
					focus_y: focus('focus_y')
				})
				.eq('id', form.get('id'))
				.select('id')
		);
	},

	// Swaps a page with its neighbour. Two pages can't share a position, so
	// one waits on a free spot (a high number) during the swap.
	move: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		const issue = await currentIssue(locals);
		const pages = await positions(locals, issue?.id);
		const from = pages.findIndex((page) => page.id === form.get('id'));
		const to = from + (form.get('dir') === 'up' ? -1 : 1);
		if (from < 0 || to < 0 || to >= pages.length) return { message: 'Saved ✓' };

		const [a, b] = [pages[from], pages[to]];
		const table = () => locals.supabase.from('magazine_pages');
		for (const [id, position] of [
			[a.id, 100000],
			[b.id, a.position],
			[a.id, b.position]
		]) {
			const { error } = await table().update({ position }).eq('id', id);
			if (error) return fail(500, { error: error.message });
		}
		return { message: 'Saved ✓' };
	},

	delete: async ({ request, locals }) => {
		await requireAdmin(locals);
		const id = (await request.formData()).get('id');
		const { data } = await locals.supabase
			.from('magazine_pages')
			.delete()
			.eq('id', id)
			.select('image_path');
		if (!data?.length) return fail(403, { error: 'Not deleted' });
		await removeFiles(locals, [publicUrl('magazine', data[0].image_path)]);
		return { message: 'Page deleted' };
	},

	texts: async ({ request, locals }) => {
		await requireAdmin(locals);
		return saveTexts(locals, await request.formData(), 'portfolio');
	}
};
