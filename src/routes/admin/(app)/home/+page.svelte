<!--
  Admin → Home (/admin/home): the full-screen video on the home page, the
  photo shown while it loads (also what visitors on slow wifi see) and the
  painter character in the menu.
-->

<script>
	import { enhance } from '$app/forms';
	import MediaField from '#lib/components/admin/MediaField.svelte';
	import Notice from '#lib/components/admin/Notice.svelte';
	import PageTexts from '#lib/components/admin/PageTexts.svelte';

	let { data, form } = $props();
	const p = $derived(data.profile);
</script>

<svelte:head>
	<title>Home · MAMBA admin</title>
</svelte:head>

<h1 class="font-display">Home</h1>
<Notice {form} />

<form method="POST" action="?/save" enctype="multipart/form-data" use:enhance class="editor">
	<input type="hidden" name="id" value={p.id} />

	<div class="fields">
		<MediaField
			label="Home video"
			name="hero_media_url"
			value={p.hero_media_url}
			folder="home"
			accept="video/*"
			hint="Plays full screen. MP4, max 50 MB."
		/>
		<MediaField
			label="Poster photo"
			name="hero_poster_url"
			value={p.hero_poster_url}
			folder="home"
			hint="Shown while the video loads, and on slow wifi."
		/>
		<MediaField
			label="Menu character"
			name="menu_character_url"
			value={p.menu_character_url}
			folder="menu"
			hint="The painter in the menu. A PNG with a see-through background works best."
		/>
	</div>

	<button class="button" type="submit">Save</button>
</form>

<PageTexts page="home" saved={data.texts} />

<style>
	h1 {
		margin-bottom: var(--space-md);
		font-size: var(--text-lg);
	}

	.editor {
		display: grid;
		gap: var(--space-lg);
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--space-lg);
	}
</style>
