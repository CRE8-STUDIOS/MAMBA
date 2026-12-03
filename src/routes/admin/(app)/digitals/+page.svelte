<!--
  Admin → Digitals (/admin/digitals): the details on the Digitals page
  (name, measurements, sizes, bio, portrait, intro video, social links) and
  the digitals photos, of which the page shows the first four.
-->

<script>
	import { enhance } from '$app/forms';
	import MediaField from '#lib/components/admin/MediaField.svelte';
	import MultiUpload from '#lib/components/admin/MultiUpload.svelte';
	import Notice from '#lib/components/admin/Notice.svelte';
	import PageTexts from '#lib/components/admin/PageTexts.svelte';
	import RowActions from '#lib/components/admin/RowActions.svelte';

	let { data, form } = $props();
	const p = $derived(data.profile);

	// Keep what's typed after saving (forms are cleared by default)
	const keep =
		() =>
		({ update }) =>
			update({ reset: false });
</script>

<svelte:head>
	<title>Digitals · MAMBA admin</title>
</svelte:head>

<h1 class="font-display">Digitals</h1>
<Notice {form} />

<form
	method="POST"
	action="?/profile"
	enctype="multipart/form-data"
	use:enhance={keep}
	class="editor"
>
	<input type="hidden" name="id" value={p.id} />

	<h2>About</h2>
	<div class="grid">
		<label>Name <input name="name" value={p.name ?? ''} required /></label>
		<label>Hair <input name="hair" value={p.hair ?? ''} /></label>
		<label>Eyes <input name="eyes" value={p.eyes ?? ''} /></label>
	</div>
	<label>
		Bio
		<textarea name="bio" aria-describedby="bio-hint">{p.bio ?? ''}</textarea>
	</label>
	<p id="bio-hint" class="hint">An empty line starts a new paragraph.</p>

	<h2>Measurements (cm)</h2>
	<div class="grid">
		<label>
			Height <input name="height_cm" type="number" min="50" max="250" value={p.height_cm ?? ''} />
		</label>
		<label>
			Bust <input name="bust_cm" type="number" min="30" max="200" value={p.bust_cm ?? ''} />
		</label>
		<label>
			Waist <input name="waist_cm" type="number" min="30" max="200" value={p.waist_cm ?? ''} />
		</label>
		<label>
			Hips <input name="hips_cm" type="number" min="30" max="200" value={p.hips_cm ?? ''} />
		</label>
	</div>

	<h2>Sizes</h2>
	<div class="grid">
		<label>Top <input name="top_size" value={p.top_size ?? ''} placeholder="S / 36" /></label>
		<label>Bottom <input name="bottom_size" value={p.bottom_size ?? ''} /></label>
		<label>Shoes <input name="shoe_size" value={p.shoe_size ?? ''} placeholder="40 EU" /></label>
	</div>

	<h2>Photo and video</h2>
	<div class="grid wide">
		<MediaField label="Portrait" name="headshot_url" value={p.headshot_url} folder="digitals" />
		<MediaField
			label="Introduction video"
			name="intro_video_url"
			value={p.intro_video_url}
			folder="digitals"
			accept="video/*"
		/>
	</div>

	<h2>Social links</h2>
	<div class="grid">
		<label>
			Instagram <input
				name="instagram_url"
				type="url"
				value={p.instagram_url ?? ''}
				placeholder="https://www.instagram.com/…"
			/>
		</label>
		<label>
			TikTok <input
				name="tiktok_url"
				type="url"
				value={p.tiktok_url ?? ''}
				placeholder="https://www.tiktok.com/@…"
			/>
		</label>
	</div>

	<button class="button" type="submit">Save</button>
</form>

<section class="photos">
	<h2>Digitals photos</h2>
	<p class="hint">The page shows the first four. Change the order with the arrows.</p>

	<ul>
		{#each data.photos as photo, i (photo.id)}
			<li>
				<img src={photo.image_url} alt="" />
				<form method="POST" action="?/alt" use:enhance={keep}>
					<input type="hidden" name="id" value={photo.id} />
					<label>
						Description
						<input name="alt_text" value={photo.alt_text} placeholder="What's in the photo" />
					</label>
					<button class="button quiet" type="submit">Save</button>
				</form>
				<RowActions
					id={photo.id}
					first={i === 0}
					last={i === data.photos.length - 1}
					what="this photo"
				/>
			</li>
		{/each}
	</ul>

	<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
		<MultiUpload label="Add photos" folder="digitals" />
	</form>
</section>

<PageTexts page="digitals" saved={data.texts} />

<style>
	h1 {
		margin-bottom: var(--space-md);
		font-size: var(--text-lg);
	}

	h2 {
		margin-top: var(--space-md);
		font-family: var(--font-body);
		font-size: 1rem;
		letter-spacing: var(--tracking-body);
	}

	.editor {
		display: grid;
		gap: var(--space-sm);
		max-width: 60rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: var(--space-md);
	}

	.grid.wide {
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
	}

	.hint {
		font-size: 0.875rem;
	}

	.photos {
		display: grid;
		gap: var(--space-md);
		max-width: 60rem;
		margin-top: var(--space-2xl);
	}

	.photos ul {
		display: grid;
		gap: var(--space-sm);
	}

	.photos li {
		display: grid;
		grid-template-columns: 6rem 1fr auto;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-sm);
		border-radius: 4px;
		background-color: var(--color-surface);
	}

	.photos li img {
		width: 6rem;
		aspect-ratio: 3 / 4;
		object-fit: cover;
	}

	.photos li form {
		display: flex;
		align-items: end;
		gap: var(--space-sm);
	}

	.photos li label {
		flex: 1;
	}

	@media (max-width: 700px) {
		.photos li {
			grid-template-columns: 5rem 1fr;
		}

		.photos li img {
			width: 5rem;
		}

		.photos li form {
			flex-wrap: wrap;
		}
	}
</style>
