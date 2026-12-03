<!--
  Work choice page (/work).
  Two big photo (or video) panels covering the whole screen: MODEL on the left,
  CONTENT CREATION on the right, each one a link to its own section. The
  background photos come from the profile (loaded once in +layout.server.js);
  without a photo a panel is plain light grey. With a mouse the photos sit
  under a shadow; hovering one clears it and shows its word in black.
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
					src={panel.image.video}
					muted
					loop
					playsinline
					preload="none"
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
			<span class="label font-display">{panel.label}</span>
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

	/* Shadow over the photo while you're not pointing at it. Hidden by
	   default; with a mouse it's shown on the panels you're not on (below).
	   (0.45 black: no token for an overlay) */
	.panel::after {
		content: '';
		position: absolute;
		inset: 0;
		background-color: rgb(0 0 0 / 0.45);
		opacity: 0;
		transition: opacity var(--duration) var(--ease-out);
	}

	/* The word in black, in the same font as the MAMBA logo: small, spaced
	   out and calm, so the photo does the talking. Above the shadow. */
	.label {
		position: relative;
		z-index: 1;
		padding: var(--space-sm);
		font-size: clamp(var(--text-sm), 2vw, var(--text-md));
		letter-spacing: 0.2em;
		line-height: var(--leading-tight);
		text-align: center;
		text-transform: uppercase;
		color: var(--color-black);
		transition: opacity var(--duration) var(--ease-out);
	}

	/* With a mouse: the photos sit under a shadow. Hovering (or keyboard
	   focus) lifts the shadow off that photo, zooms it a little and brings
	   its black word in. Touch screens can't hover, and on phone-sized
	   screens the panels are stacked, so there the photos are clear and the
	   words always show. */
	@media (hover: hover) and (min-width: 701px) {
		.panel:not(:hover, :focus-visible)::after {
			opacity: 1;
		}

		.panel:not(:hover, :focus-visible) .label {
			opacity: 0;
		}
	}

	/* ---- Spray paint on hover ----
	   The word is sprayed on from left to right, like the menu words and the
	   filter name on the Work grids: --reveal is how far the paint has got
	   (0% = nothing, 140% = all painted). Solid paint up to the edge, plus
	   speckles (SVG noise) in a band at the edge for the ragged spray-can
	   look. It starts a bit blurry, like fresh mist, and sharpens as it
	   dries. Each hover sprays it again. Without hover (phones), with
	   reduced motion or without mask support the word simply shows. */
	@property --reveal {
		syntax: '<percentage>';
		inherits: false;
		initial-value: 140%;
	}

	.label {
		mask-image:
			linear-gradient(90deg, #000 calc(var(--reveal) - 22%), transparent calc(var(--reveal) - 12%)),
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 0 0 0 -1'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='discrete' tableValues='0 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='64' height='64' filter='url(%23n)'/%3E%3C/svg%3E"),
			linear-gradient(
				90deg,
				transparent calc(var(--reveal) - 22%),
				#000 calc(var(--reveal) - 15%),
				transparent var(--reveal)
			);
		mask-size:
			100% 100%,
			64px 64px,
			100% 100%;
		mask-composite: add, intersect;
	}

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
