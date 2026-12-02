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

<ul class="sections">
	<li><a href="/admin/admins">Admins</a>: who may use the admin, and inviting someone new</li>
</ul>

<style>
	h1 {
		margin-bottom: var(--space-sm);
		font-size: var(--text-lg);
	}

	.sections {
		margin-top: var(--space-md);
	}

	.sections a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
