<!--
  Home page: the full-screen hero video.
  Video and poster come from the profile loaded in +layout.server.js.
-->

<script>
	import HeroVideo from '#lib/components/HeroVideo.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>MAMBA · Model & content creator</title>
	<meta
		name="description"
		content="MAMBA, model and content creator: digitals, portfolio and work."
	/>
</svelte:head>

<!-- The video is the visual title; this heading is for screen readers -->
<h1 class="visually-hidden">MAMBA, model and content creator</h1>

<HeroVideo src={data.profile?.hero_media_url} poster={data.profile?.hero_poster_url} />
