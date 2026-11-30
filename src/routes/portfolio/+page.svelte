<!--
  Portfolio page: a graffiti wall with a magazine you flip through.
  data.issue has the cover text (masthead, issue and season labels) and
  data.pages the photos in order, from +page.server.js; data.star is the
  spray star image. The magazine itself is added in the next step.
-->

<script>
	import { onMount } from 'svelte';
	import Wall from '#lib/components/portfolio/Wall.svelte';
	import Graffiti from '#lib/components/portfolio/Graffiti.svelte';
	import SprayStar from '#lib/components/portfolio/SprayStar.svelte';
	import PortfolioTitle from '#lib/components/portfolio/PortfolioTitle.svelte';

	let { data } = $props();

	// Intro controller. phase moves up on a timeline:
	// 1 wall and title fade in, 2 graffiti letters spray on,
	// 4 drips run down and the star pops in, 5 the magazine arrives,
	// 6 the magazine can be used. Components react to the number.
	let phase = $state(0);

	// The magazine (next step) waits for this before it slides in
	const ready = $derived(phase >= 5);

	// Same timings as the design reference, in ms after the page loads
	const TIMELINE = [
		[1, 80],
		[2, 700],
		[4, 3700],
		[5, 4300],
		[6, 5500]
	];

	onMount(() => {
		// Reduced motion: skip the show and go straight to the finished wall
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			phase = 6;
			return;
		}

		const timers = TIMELINE.map(([step, ms]) => setTimeout(() => (phase = step), ms));
		return () => timers.forEach(clearTimeout);
	});
</script>

<svelte:head>
	<title>Portfolio · MAMBA</title>
</svelte:head>

<!-- Fills the screen behind the site header -->
<section class="stage" data-ready={ready}>
	<Wall {phase} />
	<Graffiti {phase} />
	<SprayStar src={data.star} {phase} />
	<PortfolioTitle {phase} />
</section>

<style>
	.stage {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background: #161616;
	}
</style>
