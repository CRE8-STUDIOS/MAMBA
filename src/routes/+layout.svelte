<!--
  Root layout: wraps every page with the site header and the white spray
  page transition. The header gets the menu character from the profile
  loaded in +layout.server.js. The skip link lets keyboard and screen reader
  users jump past the header straight to the page.
  The admin (/admin) has its own frame, so it gets none of this, except its
  preview of a project page (/admin/preview/…), which looks like the site.
-->

<script>
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import Header from '#lib/components/Header.svelte';
	import SprayTransition from '#lib/components/SprayTransition.svelte';

	let { data, children } = $props();

	const isAdmin = $derived(
		(page.route.id?.startsWith('/admin') && !page.route.id.startsWith('/admin/preview')) ?? false
	);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if isAdmin}
	{@render children()}
{:else}
	<a class="skip-link" href="#main">Skip to content</a>

	<Header menuCharacter={data.profile?.menu_character_url} />

	<!-- tabindex -1: the skip link can move focus here -->
	<main id="main" tabindex="-1">
		{@render children()}
	</main>

	<SprayTransition />
{/if}
