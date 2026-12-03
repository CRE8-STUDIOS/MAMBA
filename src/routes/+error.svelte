<!--
  Error page (404 and anything else that goes wrong): a short message in the
  site's style and a way back home, inside the normal header and menu.
-->

<script>
	import { page } from '$app/state';

	const notFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{notFound ? 'Page not found' : 'Something went wrong'} · MAMBA</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="error">
	<h1 class="font-graffiti">{notFound ? 'Lost?' : 'Oops'}</h1>
	<p>
		{notFound
			? "This page doesn't exist (anymore)."
			: 'Something went wrong. Try again in a moment.'}
	</p>
	<a class="home font-display" href="/">Back home</a>
</section>

<style>
	.error {
		display: grid;
		justify-items: start;
		gap: var(--space-md);
		padding: var(--space-2xl) var(--page-gutter);
	}

	h1 {
		font-size: var(--text-2xl);
		text-transform: uppercase;
		color: var(--color-accent);
	}

	.home {
		border-bottom: 2px solid currentColor;
		text-transform: uppercase;
	}

	.home:hover {
		color: var(--color-accent);
	}
</style>
