<!--
  Frame of every signed-in admin page: the navigation (a sidebar on a
  computer, a bar on top on a phone) next to the page itself.
  (The public header, menu and page transition are left out for /admin in
  the root layout.)
-->

<script>
	import AdminShell from '#lib/components/admin/AdminShell.svelte';
	import AdminHeader from '#lib/components/admin/AdminHeader.svelte';

	let { data, children } = $props();
</script>

<AdminShell>
	<div class="layout">
		<AdminHeader email={data.email} />
		<main id="main" tabindex="-1">
			{@render children()}
		</main>
	</div>
</AdminShell>

<style>
	.layout {
		display: grid;
		/* minmax(0, …): the page column may shrink below its widest content,
		   so nothing pushes it wider than the screen on phones */
		grid-template-columns: 15rem minmax(0, 1fr);
		min-height: 100svh;
	}

	main {
		display: grid;
		align-content: start;
		gap: 1.5rem;
		width: 100%;
		min-width: 0;
		max-width: 64rem;
		padding: clamp(1.25rem, 4vw, 3rem);
	}

	@media (max-width: 900px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
