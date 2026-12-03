<!--
  Admin → one project (/admin/work/[id]): the basics (title, brand, type,
  colour, on the site), the cover / top / logo and the blocks the page is
  built from: photos, videos and texts, each half or full width, in any order.
  The blocks are laid out like on the page, and a preview panel shows the
  real page next to the form.
-->

<script>
	import { enhance } from '$app/forms';
	import MediaField from '#lib/components/admin/MediaField.svelte';
	import MultiUpload from '#lib/components/admin/MultiUpload.svelte';
	import Notice from '#lib/components/admin/Notice.svelte';
	import { isVideo } from '#lib/video.js';
	import PreviewPanel from '#lib/components/admin/PreviewPanel.svelte';
	import RowActions from '#lib/components/admin/RowActions.svelte';

	let { data, form } = $props();
	const p = $derived(data.project);
	const section = $derived(p.category === 'modelling' ? 'modelling' : 'content-creation');
	const blocks = $derived(p.project_images);

	// Campaigns look different on the Work page: a video over the whole row
	const campaign = $derived(p.type === 'campaign');

	// The top of the page is a video (its own, or the cover standing in)
	const heroIsVideo = $derived(isVideo(p.hero_url || p.cover_image_url));

	// How a block is named in the delete question
	const what = (block) =>
		block.media_type === 'text'
			? 'this text'
			: block.media_type === 'video'
				? 'this video'
				: 'this photo';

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
	<!-- The page as visitors will see it, reloaded after every save -->
	<PreviewPanel src="/admin/preview/{p.id}" version={data.project} />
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
		<h2>Cover, top and logo</h2>
		<div class="grid wide">
			<MediaField
				label="Cover"
				name="cover_image_url"
				value={p.cover_image_url}
				folder="projects/{p.id}"
				accept={campaign ? 'video/*' : 'image/*,video/*'}
				shape={campaign ? '3 / 2' : '3 / 4'}
				hint={campaign
					? 'A landscape video: campaigns take a whole row on the Work page.'
					: 'The card on the Work page. A photo or a video.'}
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
		{#if heroIsVideo}
			<label class="check">
				<input type="checkbox" name="hero_sound" checked={p.hero_sound} />
				Sound on the top video
			</label>
			<p class="hint">
				Shows a sound on/off button on it. It still starts silent: browsers don't allow sound until
				the visitor chooses it.
			</p>
		{/if}
	</section>

	<!-- Stays at the bottom of the screen while you scroll through the form -->
	<div class="save">
		<button class="button" type="submit">Save project</button>
	</div>
</form>

<section class="card">
	<h2>The page</h2>
	<p class="lead">
		Under the top photo, the page shows these blocks in this order. Each is half the width (two side
		by side) or the full width. Use the arrows to change the order.
	</p>

	{#if blocks.length}
		<ul class="blocks">
			{#each blocks as block, i (block.id)}
				{@const isText = block.media_type === 'text'}
				<li class:full={block.size === 'full'}>
					{#if isText}
						<span class="tag">Text</span>
					{:else if block.media_type === 'video'}
						<video src={block.image_url} muted preload="metadata"></video>
					{:else}
						<img src={block.image_url} alt="" />
					{/if}

					<form method="POST" action="?/block" use:enhance={keep}>
						<input type="hidden" name="id" value={block.id} />
						{#if isText}
							<label>
								<span class="visually-hidden">Text of block {i + 1}</span>
								<textarea
									name="body"
									placeholder="Write here. An empty line starts a new paragraph."
									>{block.body ?? ''}</textarea
								>
							</label>
						{:else}
							<label>
								<span class="visually-hidden">Description of block {i + 1}</span>
								<input name="alt_text" value={block.alt_text} placeholder="Describe it" />
							</label>
							{#if block.media_type === 'video'}
								<!-- Sound on/off button on the site (it still starts silent) -->
								<input type="hidden" name="video" value="1" />
								<label class="check">
									<input type="checkbox" name="has_sound" checked={block.has_sound} />
									Sound (on/off button)
								</label>
							{/if}
						{/if}
						<fieldset class="size">
							<legend class="visually-hidden">Width of block {i + 1}</legend>
							<label>
								<input type="radio" name="size" value="half" checked={block.size !== 'full'} />
								Half
							</label>
							<label>
								<input type="radio" name="size" value="full" checked={block.size === 'full'} />
								Full width
							</label>
						</fieldset>
						<button class="button quiet" type="submit">Save</button>
					</form>

					<div class="row">
						<span class="hint">{i + 1}</span>
						<RowActions
							id={block.id}
							first={i === 0}
							last={i === blocks.length - 1}
							what={what(block)}
						/>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	<div class="add">
		<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
			<MultiUpload label="Add photos or videos" folder="projects/{p.id}" accept="image/*,video/*" />
		</form>
		<form method="POST" action="?/addText" use:enhance>
			<button class="button quiet add-text" type="submit">+ Add text</button>
		</form>
	</div>
</section>

<style>
	.back {
		display: inline-block;
		margin-bottom: 0.5rem;
	}

	header {
		display: grid;
		gap: 0.75rem;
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

	/* The blocks two per row like on the page; a full one takes the row */
	.blocks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.25rem;
		align-items: start; /* a short text block stays short next to a photo */
	}

	.blocks li {
		display: grid;
		gap: 0.6rem;
		align-content: start;
		padding: 0.75rem;
		border: 1px solid var(--admin-line);
		border-radius: 14px;
	}

	.blocks li.full {
		grid-column: 1 / -1;
	}

	.blocks img,
	.blocks video {
		width: 100%;
		aspect-ratio: 3 / 4;
		border-radius: 10px;
		object-fit: cover;
		background-color: var(--admin-text);
	}

	.blocks .full :is(img, video) {
		aspect-ratio: 16 / 9;
	}

	.tag {
		width: fit-content;
		padding: 0.2rem 0.7rem;
		border-radius: 999px;
		background-color: var(--admin-soft);
		font-size: 0.85rem;
		color: var(--admin-muted);
	}

	.blocks form {
		display: grid;
		gap: 0.6rem;
	}

	.blocks textarea {
		min-height: 9rem;
	}

	.size {
		padding: 0;
		border: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
	}

	.size label {
		white-space: nowrap;
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.blocks .button {
		width: fit-content;
	}

	.add {
		display: grid;
		gap: 0.75rem;
	}

	.add-text {
		width: 100%;
	}

	/* Phones: one block per row, like the page */
	@media (max-width: 600px) {
		.blocks {
			grid-template-columns: 1fr;
		}
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
</style>
