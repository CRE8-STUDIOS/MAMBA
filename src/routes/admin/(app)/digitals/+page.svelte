<!--
  Admin → Digitals (/admin/digitals): the details on the Digitals page
  (name, bio, measurements, sizes, portrait, intro video, social links), the
  digitals photos (the page shows the first four) and the page's words.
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

<header>
	<h1>Digitals</h1>
	<p class="lead">Everything a casting director looks for: details, sizes and natural photos.</p>
</header>

<Notice {form} />

<form
	method="POST"
	action="?/profile"
	enctype="multipart/form-data"
	use:enhance={keep}
	class="stack"
>
	<input type="hidden" name="id" value={p.id} />

	<section class="card">
		<h2>About you</h2>
		<div class="grid">
			<label>Name <input name="name" value={p.name ?? ''} required /></label>
			<label>Hair <input name="hair" value={p.hair ?? ''} placeholder="Brown" /></label>
			<label>Eyes <input name="eyes" value={p.eyes ?? ''} placeholder="Brown" /></label>
		</div>
		<label>
			Bio
			<textarea name="bio" aria-describedby="bio-hint">{p.bio ?? ''}</textarea>
			<span id="bio-hint" class="hint">An empty line starts a new paragraph.</span>
		</label>
	</section>

	<section class="card">
		<h2>Measurements and sizes</h2>
		<p class="lead">Leave a field empty to hide it on the page.</p>
		<div class="grid small">
			<label>
				Height (cm) <input
					name="height_cm"
					type="number"
					inputmode="numeric"
					min="50"
					max="250"
					value={p.height_cm ?? ''}
				/>
			</label>
			<label>
				Bust (cm) <input
					name="bust_cm"
					type="number"
					inputmode="numeric"
					min="30"
					max="200"
					value={p.bust_cm ?? ''}
				/>
			</label>
			<label>
				Waist (cm) <input
					name="waist_cm"
					type="number"
					inputmode="numeric"
					min="30"
					max="200"
					value={p.waist_cm ?? ''}
				/>
			</label>
			<label>
				Hips (cm) <input
					name="hips_cm"
					type="number"
					inputmode="numeric"
					min="30"
					max="200"
					value={p.hips_cm ?? ''}
				/>
			</label>
			<label>Top <input name="top_size" value={p.top_size ?? ''} placeholder="S / 36" /></label>
			<label>
				Bottom <input name="bottom_size" value={p.bottom_size ?? ''} placeholder="S / 36" />
			</label>
			<label>Shoes <input name="shoe_size" value={p.shoe_size ?? ''} placeholder="40 EU" /></label>
		</div>
	</section>

	<section class="card">
		<h2>Portrait and video</h2>
		<div class="grid wide">
			<MediaField
				label="Portrait"
				name="headshot_url"
				value={p.headshot_url}
				folder="digitals"
				shape="3 / 4"
			/>
			<MediaField
				label="Introduction video"
				name="intro_video_url"
				value={p.intro_video_url}
				folder="digitals"
				accept="video/*"
				shape="16 / 9"
				hint="Shown at the bottom of the page."
			/>
		</div>
	</section>

	<section class="card">
		<h2>Social links</h2>
		<p class="lead">Paste the full link. Empty = not shown.</p>
		<div class="grid wide">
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
	</section>

	<!-- Stays at the bottom of the screen while you scroll through the form -->
	<div class="save">
		<button class="button" type="submit">Save details</button>
	</div>
</form>

<section class="card">
	<h2>Digitals photos</h2>
	<p class="lead">The page shows the first four. Use the arrows to change the order.</p>

	{#if data.photos.length}
		<ul class="photos">
			{#each data.photos as photo, i (photo.id)}
				<li>
					<img src={photo.image_url} alt="" />
					<form method="POST" action="?/alt" use:enhance={keep}>
						<input type="hidden" name="id" value={photo.id} />
						<label>
							<span class="visually-hidden">Description of photo {i + 1}</span>
							<input name="alt_text" value={photo.alt_text} placeholder="Describe the photo" />
						</label>
						<button class="button quiet" type="submit">Save</button>
					</form>
					<div class="row">
						<span class="hint">{i < 4 ? `On the page (${i + 1})` : 'Not shown'}</span>
						<RowActions
							id={photo.id}
							first={i === 0}
							last={i === data.photos.length - 1}
							what="this photo"
						/>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
		<MultiUpload label="Add photos" folder="digitals" />
	</form>
</section>

<PageTexts page="digitals" saved={data.texts} />

<style>
	.stack {
		display: grid;
		gap: 1.5rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 1rem;
	}

	.grid.small {
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
	}

	.grid.wide {
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 1.5rem;
	}

	.save {
		position: sticky;
		bottom: 0;
		padding-block: 0.75rem;
		background: linear-gradient(transparent, var(--admin-bg) 40%);
	}

	/* The photos as tiles: photo, description, arrows */
	.photos {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 1rem;
	}

	.photos li {
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}

	.photos img {
		width: 100%;
		aspect-ratio: 3 / 4;
		border-radius: 12px;
		object-fit: cover;
	}

	.photos form {
		display: flex;
		gap: 0.4rem;
	}

	.photos label {
		flex: 1;
		min-width: 0;
	}

	.photos .button {
		padding-inline: 0.8rem;
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
</style>
