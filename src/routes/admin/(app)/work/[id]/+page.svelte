<!--
  Admin → one project (/admin/work/[id]): the basics (title, brand, type,
  colour, description, on the site), the cover / top / logo photos and the
  gallery (photos and videos with a description each).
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

<header>
	<a class="back hint" href="/admin/work">← All work</a>
	<h1>{p.title}</h1>
	<p class="lead">
		{#if p.is_published}
			On the site:
			<a class="link" href="/work/{section}/{p.slug}" target="_blank" rel="noopener">
				open the page ↗
			</a>
		{:else}
			Hidden: not on the site yet. Tick “Show on the site” below when it's ready.
		{/if}
	</p>
</header>

<Notice {form} />

<form method="POST" action="?/save" enctype="multipart/form-data" use:enhance={keep} class="stack">
	<section class="card">
		<h2>The basics</h2>
		<div class="grid">
			<label>Title <input name="title" value={p.title} required /></label>
			<label>Brand <input name="brand_name" value={p.brand_name ?? ''} placeholder="PUMA" /></label>
			<label>
				Type
				<select name="type">
					{#each data.types as type (type)}
						<option value={type} selected={type === p.type}>
							{type[0].toUpperCase() + type.slice(1)}
						</option>
					{/each}
				</select>
			</label>
			<label class="colour">
				Page colour
				<input name="theme_color" type="color" value={p.theme_color} />
			</label>
		</div>
		<label>
			Description
			<textarea name="description" aria-describedby="description-hint"
				>{p.description ?? ''}</textarea
			>
			<span id="description-hint" class="hint">An empty line starts a new paragraph.</span>
		</label>
		<label class="check">
			<input type="checkbox" name="is_published" checked={p.is_published} />
			Show on the site
		</label>
		<details>
			<summary class="hint">Web address</summary>
			<label>
				The end of the page's address
				<input name="slug" value={p.slug} pattern="[a-z0-9-]+" aria-describedby="slug-hint" />
				<span id="slug-hint" class="hint">
					Small letters, numbers and dashes. Leave empty to make it from the title.
				</span>
			</label>
		</details>
	</section>

	<section class="card">
		<h2>Photos</h2>
		<div class="grid wide">
			<MediaField
				label="Cover"
				name="cover_image_url"
				value={p.cover_image_url}
				folder="projects/{p.id}"
				shape="3 / 4"
				hint="The card on the Work page."
			/>
			<MediaField
				label="Top of the page"
				name="hero_url"
				value={p.hero_url}
				folder="projects/{p.id}"
				accept="image/*,video/*"
				shape="16 / 9"
				hint="Landscape photo or video. Empty = the cover."
			/>
			<MediaField
				label="Brand logo"
				name="brand_logo_url"
				value={p.brand_logo_url}
				folder="projects/{p.id}"
				shape="16 / 9"
				hint="Next to MAMBA at the top. Empty = the brand name."
			/>
		</div>
	</section>

	<!-- Stays at the bottom of the screen while you scroll through the form -->
	<div class="save">
		<button class="button" type="submit">Save project</button>
	</div>
</form>

<section class="card">
	<h2>Gallery</h2>
	<p class="lead">
		The first one sits next to the description, the rest two per row. Videos play silently on a
		loop.
	</p>

	{#if images.length}
		<ul class="gallery">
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
							<span class="visually-hidden">Description of item {i + 1}</span>
							<input name="alt_text" value={item.alt_text} placeholder="Describe it" />
						</label>
						<button class="button quiet" type="submit">Save</button>
					</form>
					<div class="row">
						<span class="hint">{i + 1}</span>
						<RowActions
							id={item.id}
							first={i === 0}
							last={i === images.length - 1}
							what="this {item.media_type === 'video' ? 'video' : 'photo'}"
						/>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
		<MultiUpload label="Add photos or videos" folder="projects/{p.id}" accept="image/*,video/*" />
	</form>
</section>

<style>
	.back {
		display: inline-block;
		margin-bottom: 0.5rem;
	}

	.stack {
		display: grid;
		gap: 1.5rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 1rem;
	}

	.grid.wide {
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 1.5rem;
	}

	.colour input {
		width: 100%;
		height: 2.9rem;
		padding: 0.25rem;
		border: 1px solid var(--admin-line);
		border-radius: 10px;
		background-color: var(--color-white);
		cursor: pointer;
	}

	.check {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	summary {
		cursor: pointer;
		width: fit-content;
	}

	details[open] summary {
		margin-bottom: 0.75rem;
	}

	.save {
		position: sticky;
		bottom: 0;
		padding-block: 0.75rem;
		background: linear-gradient(transparent, var(--admin-bg) 40%);
	}

	.gallery {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 1rem;
	}

	.gallery li {
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}

	.gallery img,
	.gallery video {
		width: 100%;
		aspect-ratio: 3 / 4;
		border-radius: 12px;
		object-fit: cover;
		background-color: var(--admin-text);
	}

	.gallery form {
		display: flex;
		gap: 0.4rem;
	}

	.gallery label {
		flex: 1;
		min-width: 0;
	}

	.gallery .button {
		padding-inline: 0.8rem;
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
</style>
