<!--
  Work choice page (/work).
  Two big panels filling the screen under the header: MODEL on the left,
  CONTENT CREATION on the right, each one a link to its own section. The
  background photos come from the profile (loaded once in +layout.server.js);
  without a photo a panel is plain light grey.
-->

<script>
	let { data } = $props();

	// The two sections, with their background photo from the profile
	const panels = $derived([
		{ href: '/work/modelling', label: 'Model', image: data.profile?.work_modelling_cover_url },
		{
			href: '/work/content-creation',
			label: 'Content creation',
			image: data.profile?.work_content_cover_url
		}
	]);
</script>

<svelte:head>
	<title>Work · MAMBA</title>
	<meta name="description" content="Modelling and content creation work by MAMBA." />
</svelte:head>

<!-- The header shows WORK as the visible title; this one is for screen readers -->
<h1 class="visually-hidden">Work</h1>

<nav class="panels" aria-label="Work sections">
	{#each panels as panel (panel.href)}
		<a class="panel" href={panel.href}>
			{#if panel.image}
				<!-- Decorative: the word on the panel is the link text -->
				<img src={panel.image} alt="" fetchpriority="high" decoding="async" />
			{/if}
			<span class="label font-graffiti">{panel.label}</span>
		</a>
	{/each}
</nav>

<style>
	/* Light grey frame around and between the two panels, like the Figma
	   frame. Fills the screen under the header (85px = header height). */
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-sm);
		height: calc(100svh - 85px);
		min-height: 420px;
		padding: var(--space-sm);
		background-color: var(--color-surface);
	}

	/* The whole panel is the link; the photo fills it behind the word */
	.panel {
		position: relative;
		display: grid;
		place-items: center;
		overflow: hidden;
		background-color: var(--color-grey-light);
		transition: filter var(--duration) var(--ease-out);
	}

	.panel img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform var(--duration) var(--ease-out);
	}

	/* Big graffiti word, scaling with the screen (from --text-xl up to 128px) */
	.label {
		position: relative;
		padding: var(--space-sm);
		font-size: clamp(var(--text-xl), 7vw, 8rem);
		line-height: var(--leading-tight);
		text-align: center;
		text-transform: uppercase;
		color: var(--color-text);
	}

	/* Hover or keyboard focus: that photo zooms in a little and the other
	   panel dims, so it's clear which one you're about to open */
	.panel:hover img,
	.panel:focus-visible img {
		transform: scale(1.04);
	}

	.panels:has(.panel:hover) .panel:not(:hover),
	.panels:has(.panel:focus-visible) .panel:not(:focus-visible) {
		filter: brightness(0.75);
	}

	.panel:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: -3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.panel,
		.panel img {
			transition: none;
		}

		.panel:hover img,
		.panel:focus-visible img {
			transform: none;
		}
	}

	/* Phones and small tablets: the panels stack, each about half the screen */
	@media (max-width: 700px) {
		.panels {
			grid-template-columns: 1fr;
			grid-template-rows: 1fr 1fr;
		}
	}
</style>
