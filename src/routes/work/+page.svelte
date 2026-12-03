<!--
  Work choice page (/work).
  Two big photo (or video) panels covering the whole screen: MODEL on the left,
  CONTENT CREATION on the right, each one a link to its own section. The
  background photos come from the profile (loaded once in +layout.server.js);
  without a photo a panel is plain light grey. The photos sit under a shadow;
  with a mouse, hovering one clears it and shows its word in red. On phones
  the shadow and the words always show.
-->

<script>
	import { t } from '#lib/texts.js';
	import { coverVideo } from '#lib/video.js';

	let { data } = $props();

	// The two sections, with their background photo (resized in +layout.server.js)
	const panels = $derived([
		{
			href: '/work/modelling',
			label: t(data.texts, 'work.model'),
			image: data.workCovers.modelling
		},
		{
			href: '/work/content-creation',
			label: t(data.texts, 'work.content_creation'),
			image: data.workCovers.content
		}
	]);
</script>

<svelte:head>
	<title>{t(data.texts, 'menu.work')} · MAMBA</title>
	<meta name="description" content={t(data.texts, 'meta.work_description')} />
</svelte:head>

<!-- The header shows WORK as the visible title; this one is for screen readers -->
<h1 class="visually-hidden">Work</h1>

<nav class="panels" aria-label="Work sections">
	{#each panels as panel (panel.href)}
		<a class="panel" href={panel.href}>
			{#if panel.image?.video}
				<!-- A moving background: silent, on a loop, while on screen.
				     Decorative and not focusable: the panel is the link. -->
				<video
					src="{panel.image.video}#t=0.1"
					muted
					loop
					playsinline
					preload="metadata"
					aria-hidden="true"
					tabindex="-1"
					use:coverVideo
				></video>
			{:else if panel.image}
				<!-- Decorative: the word on the panel is the link text -->
				<img
					src={panel.image.src}
					srcset={panel.image.srcset}
					sizes="(max-width: 700px) 100vw, 50vw"
					alt=""
					fetchpriority="high"
				/>
			{/if}
			<!-- Each word on its own line (CONTENT above CREATION) -->
			<span class="label font-display spray">
				{#each panel.label.split(' ') as word, i (i)}<span class="word">{word}</span>{/each}
			</span>
		</a>
	{/each}
</nav>

<style>
	/* The two photos cover the whole screen, edge to edge. The negative
	   margin pulls them up behind the header (85px = header height), which
	   has no background, so the logo and menu sit on top of the photos. */
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		height: 100svh;
		min-height: 420px;
		margin-top: -85px;
	}

	/* The whole panel is the link; the photo fills it behind the word */
	.panel {
		position: relative;
		display: grid;
		place-items: center;
		overflow: hidden;
		background-color: var(--color-grey-light);
	}

	.panel img,
	.panel video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform var(--duration) var(--ease-out);
	}

	/* Shadow over the photo. With a mouse it lifts off the panel you point
	   at (below); on phones and tablets it always stays.
	   (0.45 black: no token for an overlay) */
	.panel::after {
		content: '';
		position: absolute;
		inset: 0;
		background-color: rgb(0 0 0 / 0.45);
		transition: opacity var(--duration) var(--ease-out);
	}

	/* The word in red with a thin black outline (so it reads on any photo),
	   in the same font as the MAMBA logo: small, spaced out and calm, so the
	   photo does the talking. Above the shadow. */
	.label {
		position: relative;
		z-index: 1;
		padding: var(--space-sm);
		font-size: clamp(var(--text-sm), 2vw, var(--text-md));
		letter-spacing: 0.2em;
		line-height: var(--leading-tight);
		text-align: center;
		text-transform: uppercase;
		color: var(--color-accent);
		text-shadow:
			-1px -1px 0 var(--color-black),
			1px -1px 0 var(--color-black),
			-1px 1px 0 var(--color-black),
			1px 1px 0 var(--color-black),
			0 -1px 0 var(--color-black),
			0 1px 0 var(--color-black),
			-1px 0 0 var(--color-black),
			1px 0 0 var(--color-black);
		transition: opacity var(--duration) var(--ease-out);
	}

	.word {
		display: block;
	}

	/* With a mouse: the photos sit under a shadow. Hovering (or keyboard
	   focus) lifts the shadow off that photo, zooms it a little and brings
	   its red word in. Touch screens can't hover, and on phone-sized
	   screens the panels are stacked, so there the shadow and the words
	   always show. */
	@media (hover: hover) and (min-width: 701px) {
		.panel:is(:hover, :focus-visible)::after {
			opacity: 0;
		}

		.panel:not(:hover, :focus-visible) .label {
			opacity: 0;
		}
	}

	/* ---- Spray paint on hover ----
	   The word is sprayed on from left to right with .spray (see
	   stylesheet.css), like the menu words and the filter name on the Work
	   grids. It starts a bit blurry, like fresh mist, and sharpens as it
	   dries. Each hover sprays it again. Without hover (phones), with reduced
	   motion or without mask support the word simply shows. */
	@media (hover: hover) and (min-width: 701px) and (prefers-reduced-motion: no-preference) {
		.panel:is(:hover, :focus-visible) .label {
			animation:
				spray 0.7s var(--ease-out) both,
				dry 1.2s var(--ease-out) both;
		}
	}

	@keyframes spray {
		from {
			--reveal: 0%;
		}
		to {
			--reveal: 140%;
		}
	}

	@keyframes dry {
		from {
			filter: blur(2px);
		}
		to {
			filter: none;
		}
	}

	.panel:hover :is(img, video),
	.panel:focus-visible :is(img, video) {
		transform: scale(1.04);
	}

	/* Pressing a panel: the photo eases back a touch, like pushing a button */
	.panel:active :is(img, video) {
		transform: scale(1.01);
	}

	.panel:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: -3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.panel::after,
		.panel img,
		.panel video,
		.label {
			transition: none;
		}

		.panel:hover :is(img, video),
		.panel:focus-visible :is(img, video) {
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
