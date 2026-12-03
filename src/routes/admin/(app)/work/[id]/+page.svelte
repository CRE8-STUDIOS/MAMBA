<!--
  Admin → one project (/admin/work/[id]): title, link name, type, brand,
  cover, hero, description, page colour and published, then the gallery
  (photos and videos with a description each).
-->

<script>
	import { enhance } from '$app/forms';
	import MediaField from '#lib/components/admin/MediaField.svelte';
	import MultiUpload from '#lib/components/admin/MultiUpload.svelte';
	import Notice from '#lib/components/admin/Notice.svelte';
	import RowActions from '#lib/components/admin/RowActions.svelte';

	let { data, form } = $props();
	const p = $derived(data.project);
	const section = $derived(p.category === 'modelling' ? 'modelling' : 'content-creation');
	const images = $derived(p.project_images);

	// Keep what's typed after saving (forms are cleared by default)
	const keep =
		() =>
		({ update }) =>
			update({ reset: false });
</script>

<svelte:head>
	<title>{p.title} · MAMBA admin</title>
</svelte:head>

<p class="back"><a href="/admin/work">← All work</a></p>
<h1 class="font-display">{p.title}</h1>
<p class="live">
	{#if p.is_published}
		Live at <a href="/work/{section}/{p.slug}" target="_blank" rel="noopener">
			/work/{section}/{p.slug} ↗
		</a>
	{:else}
		Hidden: not on the site yet.
	{/if}
</p>
<Notice {form} />

<form method="POST" action="?/save" enctype="multipart/form-data" use:enhance={keep} class="editor">
	<div class="grid">
		<label>Title <input name="title" value={p.title} required /></label>
		<label>
			Link name
			<input name="slug" value={p.slug} pattern="[a-z0-9-]+" aria-describedby="slug-hint" />
		</label>
		<label>
			Type
			<select name="type">
				{#each data.types as type (type)}
					<option value={type} selected={type === p.type}>{type}</option>
				{/each}
			</select>
		</label>
		<label>Brand <input name="brand_name" value={p.brand_name ?? ''} placeholder="PUMA" /></label>
		<label>
			Page colour
			<input name="theme_color" type="color" value={p.theme_color} />
		</label>
	</div>
	<p id="slug-hint" class="hint">
		The end of the web address. Small letters, numbers and dashes; empty = made from the title.
	</p>

	<label>
		Description
		<textarea name="description" aria-describedby="description-hint">{p.description ?? ''}</textarea
		>
	</label>
	<p id="description-hint" class="hint">An empty line starts a new paragraph.</p>

	<div class="grid wide">
		<MediaField
			label="Cover (grid card)"
			name="cover_image_url"
			value={p.cover_image_url}
			folder="projects/{p.id}"
			hint="Portrait, shown 3:4 on the Work page."
		/>
		<MediaField
			label="Top of the page"
			name="hero_url"
			value={p.hero_url}
			folder="projects/{p.id}"
			accept="image/*,video/*"
			hint="Landscape photo or video. Empty = the cover."
		/>
		<MediaField
			label="Brand logo"
			name="brand_logo_url"
			value={p.brand_logo_url}
			folder="projects/{p.id}"
			hint="Shown next to MAMBA. Empty = the brand name."
		/>
	</div>

	<label class="check">
		<input type="checkbox" name="is_published" checked={p.is_published} />
		Show on the site
	</label>

	<button class="button" type="submit">Save</button>
</form>

<section class="gallery">
	<h2>Gallery</h2>
	<p class="hint">
		The first one sits next to the description, the rest two per row. Videos play silently on a
		loop.
	</p>

	<ul>
		{#each images as item, i (item.id)}
			<li>
				{#if item.media_type === 'video'}
					<video src={item.image_url} muted preload="metadata"></video>
				{:else}
					<img src={item.image_url} alt="" />
				{/if}
				<form method="POST" action="?/alt" use:enhance={keep}>
					<input type="hidden" name="id" value={item.id} />
					<label>
						Description
						<input name="alt_text" value={item.alt_text} placeholder="What's in it" />
					</label>
					<button class="button quiet" type="submit">Save</button>
				</form>
				<RowActions
					id={item.id}
					first={i === 0}
					last={i === images.length - 1}
					what="this {item.media_type === 'video' ? 'video' : 'photo'}"
				/>
			</li>
		{/each}
	</ul>

	<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
		<MultiUpload label="Add photos or videos" folder="projects/{p.id}" accept="image/*,video/*" />
	</form>
</section>

<style>
	.back {
		margin-bottom: var(--space-sm);
		font-size: 0.875rem;
	}

	h1 {
		font-size: var(--text-lg);
	}

	.live {
		margin-bottom: var(--space-md);
	}

	.back a,
	.live a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	h2 {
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
		margin-top: var(--space-md);
	}

	input[type='color'] {
		height: 2.6rem;
		padding: 0.2rem;
	}

	.check {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		margin-block: var(--space-sm);
	}

	.hint {
		font-size: 0.875rem;
	}

	.gallery {
		display: grid;
		gap: var(--space-md);
		max-width: 60rem;
		margin-top: var(--space-2xl);
	}

	.gallery ul {
		display: grid;
		gap: var(--space-sm);
	}

	.gallery li {
		display: grid;
		grid-template-columns: 6rem 1fr auto;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-sm);
		border-radius: 4px;
		background-color: var(--color-surface);
	}

	.gallery li img,
	.gallery li video {
		width: 6rem;
		aspect-ratio: 3 / 4;
		object-fit: cover;
		background-color: var(--color-black);
	}

	.gallery li form {
		display: flex;
		align-items: end;
		gap: var(--space-sm);
	}

	.gallery li label {
		flex: 1;
	}

	@media (max-width: 700px) {
		.gallery li {
			grid-template-columns: 5rem 1fr;
		}

		.gallery li img,
		.gallery li video {
			width: 5rem;
		}

		.gallery li form {
			flex-wrap: wrap;
		}
	}
</style>
