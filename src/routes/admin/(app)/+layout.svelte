<!--
  Frame of every signed-in admin page: the admin header and the page itself.
  (The public header, menu and page transition are left out for /admin in
  the root layout.)
-->

<script>
	import AdminShell from '#lib/components/admin/AdminShell.svelte';
	import AdminHeader from '#lib/components/admin/AdminHeader.svelte';

	let { data, children } = $props();
</script>

<AdminShell>
	<AdminHeader email={data.email} />
	<main id="main" tabindex="-1">
		{@render children()}
	</main>
</AdminShell>
