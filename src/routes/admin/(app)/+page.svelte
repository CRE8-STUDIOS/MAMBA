<!--
  Admin overview (/admin): a friendly start page with a tile per part of the
  site. Each tile says what you can change there.
-->

<script>
	import { onMount } from 'svelte';

	let { data } = $props();

	const tiles = [
		{
			href: '/admin/home',
			title: 'Home',
			text: 'The video, its poster photo, the menu character and the menu words.'
		},
		{
			href: '/admin/digitals',
			title: 'Digitals',
			text: 'Name, measurements, sizes, bio, portrait, video, links and the digitals photos.'
		},
		{
			href: '/admin/portfolio',
			title: 'Portfolio',
			text: 'The magazine: its cover and every page.'
		},
		{
			href: '/admin/work',
			title: 'Work',
			text: 'Every modelling and content creation project, and the filter words.'
		},
		{
			href: '/admin/admins',
			title: 'Admins',
			text: 'Who can use this admin, and inviting someone.'
		}
	];

	// "Good morning / afternoon / evening" by your own clock, so it's set in the
	// browser (the server may be in another time zone); "Welcome" until then
	let greeting = $state('Welcome');
	onMount(() => {
		const hour = new Date().getHours();
		greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
	});
</script>

<svelte:head>
	<title>Admin · MAMBA</title>
</svelte:head>

<header>
	<h1>{greeting}</h1>
	<p class="lead">What would you like to change today? Signed in as {data.email}.</p>
</header>

<ul class="tiles">
	{#each tiles as tile (tile.href)}
		<li>
			<a class="card" href={tile.href}>
				<h2>{tile.title} <span aria-hidden="true">→</span></h2>
				<p class="hint">{tile.text}</p>
			</a>
		</li>
	{/each}
</ul>

<style>
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 1rem;
	}

	.tiles a {
		height: 100%;
		gap: 0.4rem;
		transition:
			transform 0.15s,
			box-shadow 0.15s;
	}

	.tiles a:hover {
		transform: translateY(-2px);
		box-shadow: 0 12px 32px rgb(0 0 0 / 0.08);
	}

	h2 span {
		display: inline-block;
		transition: translate 0.15s;
	}

	.tiles a:hover h2 span {
		translate: 0.25rem 0;
	}
</style>
