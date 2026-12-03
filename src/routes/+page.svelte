<!--
  Home page: the full-screen hero video.
  Video and poster come from the profile loaded in +layout.server.js.
-->

<script>
	import HeroVideo from '#lib/components/HeroVideo.svelte';
	import { t } from '#lib/texts.js';

	let { data } = $props();
</script>

<svelte:head>
	<title>{t(data.texts, 'meta.home_title')}</title>
	<meta name="description" content={t(data.texts, 'meta.home_description')} />
	<!-- The poster is the first big thing on screen: fetch it straight away -->
	{#if data.profile?.hero_poster_url}
		<link rel="preload" as="image" href={data.profile.hero_poster_url} fetchpriority="high" />
	{/if}
</svelte:head>

<!-- The video is the visual title; this heading is for screen readers -->
<h1 class="visually-hidden">MAMBA, model and content creator</h1>

<HeroVideo src={data.profile?.hero_media_url} poster={data.profile?.hero_poster_url} />
