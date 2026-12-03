// Admin → Digitals: the profile details shown on the Digitals page and the
// digitals photos (the page shows the first four).

import { fail } from '@sveltejs/kit';
import {
	requireAdmin,
	loadTexts,
	saveTexts,
	saveFields,
	uploadedFiles,
	removeFiles,
	reorder,
	nextOrder,
	done,
	text
} from '#lib/server/admin.js';

export async function load({ locals }) {
	const [{ data: profile }, { data: photos }, texts] = await Promise.all([
		locals.supabase.from('profile').select('*').limit(1).single(),
		locals.supabase.from('digitals').select('id, image_url, alt_text').order('sort_order'),
		loadTexts(locals, 'digitals')
	]);
	return { profile, photos: photos ?? [], texts };
}

export const actions = {
	// Name, measurements, sizes, bio, portrait, video and social links
	profile: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		if (!text(form, 'name')) return fail(400, { error: 'The name can’t be empty' });
		return saveFields(locals, 'profile', form.get('id'), form, [
			'name',
			{ column: 'height_cm', number: true },
			{ column: 'bust_cm', number: true },
			{ column: 'waist_cm', number: true },
			{ column: 'hips_cm', number: true },
			'top_size',
			'bottom_size',
			'shoe_size',
			'hair',
			'eyes',
			'bio',
			{ column: 'headshot_url', file: 'digitals' },
			{ column: 'intro_video_url', file: 'digitals' },
			'instagram_url',
			'tiktok_url'
		]);
	},

	// New photos, added at the end
	add: async ({ request, locals }) => {
		await requireAdmin(locals);
		const { files, errors } = await uploadedFiles(locals, await request.formData(), 'digitals');
		if (!files.length) return fail(400, { error: errors[0] ?? 'Choose one or more photos' });

		const start = await nextOrder(locals, 'digitals');
		const result = done(
			await locals.supabase
				.from('digitals')
				.insert(files.map((file, i) => ({ image_url: file.url, sort_order: start + i })))
				.select('id'),
			`${files.length} photo${files.length > 1 ? 's' : ''} added`
		);
		return errors.length && !('status' in result)
			? fail(400, { error: errors.join(', ') })
			: result;
	},

	// The description of one photo (for screen readers)
	alt: async ({ request, locals }) => {
		await requireAdmin(locals);
		const form = await request.formData();
		return done(
			await locals.supabase
				.from('digitals')
				.update({ alt_text: text(form, 'alt_text') })
				.eq('id', form.get('id'))
				.select('id')
		);
	},

	move: async ({ request, locals }) => {
		await requireAdmin(locals);
		return reorder(locals, 'digitals', await request.formData());
	},

	delete: async ({ request, locals }) => {
		await requireAdmin(locals);
		const id = (await request.formData()).get('id');
		const { data } = await locals.supabase
			.from('digitals')
			.delete()
			.eq('id', id)
			.select('image_url');
		if (!data?.length) return fail(403, { error: 'Not deleted' });
		await removeFiles(locals, [data[0].image_url]);
		return { message: 'Photo deleted' };
	},

	texts: async ({ request, locals }) => {
		await requireAdmin(locals);
		return saveTexts(locals, await request.formData(), 'digitals');
	}
};
