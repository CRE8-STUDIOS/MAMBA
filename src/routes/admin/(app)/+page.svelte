<!--
  Admin overview (/admin): what can be edited where.
-->

<script>
	let { data } = $props();
</script>

<svelte:head>
	<title>Admin · MAMBA</title>
</svelte:head>

<h1 class="font-display">Welcome</h1>
<p>Signed in as {data.email}.</p>
<p>What would you like to change?</p>

<ul class="sections">
	<li><a href="/admin/home">Home</a>: the video, its poster photo and the menu character</li>
	<li>
		<a href="/admin/digitals">Digitals</a>: name, measurements, sizes, bio, portrait, video, links
		and the digitals photos
	</li>
	<li><a href="/admin/portfolio">Portfolio</a>: the magazine's cover and pages</li>
	<li>
		<a href="/admin/work">Work</a>: the photos of the Work page and every modelling and content
		creation project
	</li>
	<li><a href="/admin/texts">Texts</a>: every fixed word on the site (menu, buttons, titles…)</li>
	<li><a href="/admin/admins">Admins</a>: who may use the admin, and inviting someone new</li>
</ul>

<style>
	h1 {
		margin-bottom: var(--space-sm);
		font-size: var(--text-lg);
	}

	.sections {
		display: grid;
		gap: var(--space-xs);
		max-width: 44rem;
		margin-top: var(--space-md);
	}

	.sections a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
