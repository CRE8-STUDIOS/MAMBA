<!--
  Admin → Home (/admin/home): the full-screen video on the home page, the
  photo shown while it loads (also what visitors on slow wifi see), the
  painter character in the menu, and the menu words and home page title.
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

<header>
	<h1>Home</h1>
	<p class="lead">The first thing visitors see, and the menu on every page.</p>
</header>

<Notice {form} />

<form
	method="POST"
	action="?/save"
	enctype="multipart/form-data"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
	class="card"
>
	<h2>Video and photos</h2>
	<input type="hidden" name="id" value={p.id} />

	<div class="fields">
		<MediaField
			label="Home video"
			name="hero_media_url"
			value={p.hero_media_url}
			folder="home"
			accept="video/*"
			shape="16 / 9"
			hint="Plays full screen. MP4, up to 50 MB."
		/>
		<MediaField
			label="Poster photo"
			name="hero_poster_url"
			value={p.hero_poster_url}
			folder="home"
			shape="16 / 9"
			hint="Shown while the video loads, and to visitors on slow wifi."
		/>
		<MediaField
			label="Menu character"
			name="menu_character_url"
			value={p.menu_character_url}
			folder="menu"
			shape="1 / 1"
			hint="The painter in the menu. A PNG with a see-through background works best."
		/>
	</div>

	<button class="button" type="submit">Save</button>
</form>

<PageTexts page="home" saved={data.texts} />

<style>
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 1.5rem;
	}
</style>
