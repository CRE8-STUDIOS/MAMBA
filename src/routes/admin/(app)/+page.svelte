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
<p>What would you like to change? Each page has its photos, videos and words in one place.</p>

<ul class="sections">
	<li>
		<a href="/admin/home">Home</a>: the video, its poster photo, the menu character and the menu
		words
	</li>
	<li>
		<a href="/admin/digitals">Digitals</a>: name, measurements, sizes, bio, portrait, video, links,
		the digitals photos and the page's labels
	</li>
	<li>
		<a href="/admin/portfolio">Portfolio</a>: the magazine's cover and pages, and the page's buttons
	</li>
	<li>
		<a href="/admin/work">Work</a>: the photos of the Work page, every modelling and content
		creation project, and the filter words
	</li>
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
