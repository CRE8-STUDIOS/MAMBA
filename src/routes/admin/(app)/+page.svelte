<!--
  Admin overview (/admin): what can be edited where. Each section gets a link
  here as it is built.
-->

<script>
	let { data } = $props();
</script>

<svelte:head>
	<title>Admin · MAMBA</title>
</svelte:head>

<h1 class="font-display">Welcome</h1>
<p>Signed in as {data.email}.</p>
<p>The editors for each part of the site appear here as they are added.</p>

<style>
	h1 {
		margin-bottom: var(--space-sm);
		font-size: var(--text-lg);
	}
</style>
