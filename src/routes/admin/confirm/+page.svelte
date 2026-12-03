<!--
  Shown when a confirmation link didn't work (/admin/confirm): it was used
  already, expired, or opened in another browser. A working link never shows
  this page; it goes straight on to the admin.
-->

<script>
	import AdminShell from '#lib/components/admin/AdminShell.svelte';
</script>

<svelte:head>
	<title>Confirm account · MAMBA admin</title>
</svelte:head>

<AdminShell>
	<section class="narrow card">
		<h1 class="font-display">Link didn't work</h1>
		<p role="alert">
			This confirmation link was already used or has expired. If your account is confirmed, just
			sign in.
		</p>
		<a href="/admin/login">Go to sign in</a>
	</section>
</AdminShell>

<style>
	.narrow {
		display: grid;
		gap: var(--space-md);
		width: min(calc(100% - 2rem), 26rem);
		margin: 15svh auto 2rem;
	}

	h1 {
		font-size: var(--text-lg);
	}

	a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
