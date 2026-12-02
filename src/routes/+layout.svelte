<!--
  Root layout: wraps every page with the site header and the white spray
  page transition. The header gets the menu character from the profile
  loaded in +layout.server.js. The skip link lets keyboard and screen reader
  users jump past the header straight to the page.
-->

<script>
	import favicon from '#lib/assets/favicon.svg';
	import Header from '#lib/components/Header.svelte';
	import SprayTransition from '#lib/components/SprayTransition.svelte';

	let { data, children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a class="skip-link" href="#main">Skip to content</a>

<Header menuCharacter={data.profile?.menu_character_url} />

<!-- tabindex -1: the skip link can move focus here -->
<main id="main" tabindex="-1">
	{@render children()}
</main>

<SprayTransition />
