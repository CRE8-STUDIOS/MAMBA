<!--
  Project grid with type filters, shared by /work/modelling and
  /work/content-creation. Filters are links that set ?type=…, so a filtered
  view can be shared; "All" links back to the page without a param.
  Top: the filters on the left, the active filter's name very big on the
  right. Below: the projects as portrait cards, two per row. Campaigns are
  different: their card takes the whole row (the space of two) and its cover
  is a video.
-->

<script>
	import { page } from '$app/state';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { reveal, imageFade } from '#lib/reveal.js';
	import { sprayWord } from '#lib/spray.js';
	import { t } from '#lib/texts.js';
	import { coverVideo } from '#lib/video.js';

	let { title, data } = $props();

	// Filter names from the admin's Texts page (key filter.<type>)
	const word = (key) => t(page.data.texts, key);
	const label = (type) => word(`filter.${type}`);

	// Name shown big on the right: the active filter, or ALL
	const activeLabel = $derived(data.type ? label(data.type) : word('filter.all'));

	// The filter links: All first, then this category's types
	const filters = $derived([
		{ href: page.url.pathname, label: word('filter.all'), current: !data.type },
		...data.types.map((type) => ({
			href: `?type=${type}`,
			label: label(type),
			current: data.type === type
		}))
	]);

	// Filter change: cards that stay glide to their new spot (flip) and the
	// ones that drop out fade away. Instant with reduced motion. matchMedia
	// only exists in the browser, so the server renders without motion.
	const reduced =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const glide = { duration: reduced ? 0 : 450, easing: cubicOut };
	const leave = { duration: reduced ? 0 : 150 };

	// Unique id for the underline's SVG filter, so it can't clash with another
	const uid = $props.id();
	const filterId = `scribble-${uid}`;
</script>

<!-- Tab title with the filter, e.g. "Modelling – Runway · MAMBA" -->
<svelte:head>
	<title>{title}{data.type ? ` – ${activeLabel}` : ''} · MAMBA</title>
	<meta name="description" content={word('meta.work_description')} />
</svelte:head>

<!-- The header shows the section name; this heading is for screen readers -->
<h1 class="visually-hidden">{title}</h1>

<div class="top">
	<nav class="filters" aria-label="Filter projects">
		<ul>
			{#each filters as filter (filter.label)}
				<li>
					<!-- noscroll: switching filter keeps you where you are on the page -->
					<a
						class="filter font-graffiti"
						href={filter.href}
						aria-current={filter.current ? 'page' : undefined}
						data-sveltekit-noscroll
					>
						{filter.label}
						{#if filter.current}
							<!-- Red scribbled underline: a wavy line roughened with the same
							     "texture" filter as the menu icons (noise displacement,
							     scale 8), drawn in from left to right -->
							<svg
								class="underline"
								viewBox="0 0 100 12"
								preserveAspectRatio="none"
								aria-hidden="true"
							>
								<defs>
									<filter
										id={filterId}
										x="-5"
										y="-6"
										width="110"
										height="24"
										filterUnits="userSpaceOnUse"
									>
										<feTurbulence
											type="fractalNoise"
											baseFrequency="0.25"
											numOctaves="3"
											seed="6853"
										/>
										<feDisplacementMap
											in="SourceGraphic"
											scale="8"
											xChannelSelector="R"
											yChannelSelector="G"
										/>
									</filter>
								</defs>
								<path d="M3 7C18 3 34 9 52 6S84 4 97 7" pathLength="1" filter="url(#{filterId})" />
							</svg>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	</nav>

	<!-- {#key} makes a new element for each filter, so the spray plays again.
	     sprayWord puts the overspray canvas next to the word in this wrapper. -->
	{#key activeLabel}
		<div class="active-word" use:sprayWord>
			<p class="active-label font-graffiti" aria-hidden="true">{activeLabel}</p>
		</div>
	{/key}
</div>

{#if data.projects.length}
	<ul class="grid">
		{#each data.projects as project, i (project.id)}
			<li class:wide={project.type === 'campaign'} animate:flip={glide} out:fade={leave}>
				<!-- The whole card is the link; neighbours fade in one after the other -->
				<a class="card" href={project.url} use:reveal={(i % 2) * 120}>
					{#if project.cover?.video}
						<!-- A moving cover (campaigns): silent, on a loop, only while on
						     screen. Decorative like the photo, so hidden from screen
						     readers and not focusable: the card itself is the link. -->
						<video
							src={project.cover.video}
							muted
							loop
							playsinline
							preload="none"
							aria-hidden="true"
							tabindex="-1"
							use:coverVideo
						></video>
					{:else if project.cover}
						<!-- Decorative: the title is the link text. Several sizes:
						     half the screen, or all of it on phones. -->
						<img
							src={project.cover.src}
							srcset={project.cover.srcset}
							sizes={project.type === 'campaign' ? '100vw' : '(max-width: 700px) 100vw, 50vw'}
							alt=""
							loading="lazy"
							decoding="async"
							use:imageFade
						/>
					{/if}
					<h2 class="card-title font-graffiti">{project.title}</h2>
					<span class="arrow-outline" aria-hidden="true"><span class="arrow"></span></span>
				</a>
			</li>
		{/each}
	</ul>
{:else}
	<p class="empty font-graffiti">{word('work.empty')}</p>
{/if}

<style>
	/* ---- Top: filters left, big active name right ---- */
	/* overflow-x: clip cuts off the overspray canvas at the screen edge, so
	   it never makes the page scroll sideways (drips below stay visible) */
	.top {
		display: flex;
		justify-content: space-between;
		align-items: start;
		gap: var(--space-lg);
		padding: var(--space-lg) var(--page-gutter);
		background-color: var(--color-bg);
		overflow-x: clip;
	}

	.filters ul {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	.filter {
		position: relative;
		display: inline-block;
		font-size: var(--text-lg);
		line-height: 1.2;
		text-transform: uppercase;
	}

	/* Hover: the word turns red and slides a little to the right, as if
	   it's about to be picked */
	.filter {
		transition:
			color var(--duration) var(--ease-out),
			translate var(--duration) var(--ease-out);
	}

	.filter:not([aria-current]):hover {
		color: var(--color-accent);
		translate: var(--space-xs) 0;
	}

	.filter:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 4px;
	}

	/* Hangs just under the word, a little wider than it */
	.underline {
		position: absolute;
		left: -4%;
		bottom: -0.15em;
		width: 108%;
		height: 0.35em;
		overflow: visible;
		pointer-events: none;
	}

	/* Hidden until drawn, or the round line cap would show as a dot */
	.underline path {
		fill: none;
		stroke: var(--color-accent);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw 0.6s var(--ease-out) 0.1s forwards;
	}

	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	/* The active filter's name, very big and faded */
	/* Holds the word and the overspray canvas */
	.active-word {
		position: relative;
		min-width: 0;
	}

	/* The graffiti letters stick out of their line box (above and at the
	   sides). The spray mask only covers the element's box, so it gets some
	   padding to keep the letters whole, and the same negative margin so the
	   word stays in the same place. */
	.active-label {
		padding: 0.2em 0.15em;
		margin: -0.2em -0.15em;
		font-size: var(--text-3xl);
		line-height: var(--leading-tight);
		text-align: right;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	/* ---- Spray effect on the big word ----
	   Same spray mask as the menu words in Header.svelte: --reveal is how far
	   the paint has got, left to right (0% = nothing, 140% = all painted).
	   Solid paint up to the edge, plus speckles (SVG noise) that only show in
	   a band at the edge, which gives the ragged spray-can edge. sprayWord()
	   in #lib/spray.js moves --reveal behind the nozzle and adds the overspray
	   dots and drips. The word starts a bit blurry, like fresh mist, and
	   sharpens as it dries. Without JavaScript or with reduced motion it
	   simply shows. */
	@property --reveal {
		syntax: '<percentage>';
		inherits: false;
		initial-value: 140%;
	}

	.active-label {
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
		animation: dry 1.2s var(--ease-out) both;
	}

	@keyframes dry {
		from {
			filter: blur(0.025em); /* scales with the word: 3px on desktop */
		}
		to {
			filter: none;
		}
	}

	/* ---- Grid: two portrait cards per row ---- */
	/* dense: when a campaign takes a whole row, the next normal card moves up
	   into the gap it would leave, so there are no holes */
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-auto-flow: row dense;
		gap: var(--space-md);
		padding: 0 var(--page-gutter) var(--space-2xl);
		background-color: var(--color-bg);
	}

	/* A campaign takes the whole row: as tall as the cards next to it would
	   be, so twice as wide (3:2) */
	.wide {
		grid-column: 1 / -1;
	}

	.wide .card {
		aspect-ratio: 3 / 2;
	}

	/* Fixed 3:4 shape, so nothing jumps while the photos load */
	.card {
		position: relative;
		display: block;
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background-color: var(--color-surface);
	}

	.card img,
	.card video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 1.2s var(--ease-out);
	}

	.card-title {
		position: absolute;
		top: var(--space-md);
		left: var(--space-md);
		right: var(--space-md);
		font-size: var(--text-lg);
		line-height: 1.1;
		/* White with a thin black outline, so it reads on any photo or video */
		color: var(--color-white);
		text-shadow:
			-1px -1px 0 var(--color-black),
			1px -1px 0 var(--color-black),
			-1px 1px 0 var(--color-black),
			1px 1px 0 var(--color-black),
			0 -1px 0 var(--color-black),
			0 1px 0 var(--color-black),
			-1px 0 0 var(--color-black),
			1px 0 0 var(--color-black);
	}

	/* Round arrow button: a scribbled circle and arrow in the style of the
	   menu icon. The SVG is a mask, so it's drawn in the text colour. */
	.arrow {
		position: absolute;
		right: var(--space-md);
		bottom: var(--space-md);
		width: var(--space-lg);
		aspect-ratio: 1;
		background-color: var(--color-white);
		mask: url('/icons/arrow-right.svg') center / contain no-repeat;
		transition: transform var(--duration) var(--ease-out);
	}

	/* The same thin black outline as the title. A mask cuts off shadows, so
	   it's drawn on the wrapper around the arrow. */
	.arrow-outline {
		position: absolute;
		right: var(--space-md);
		bottom: var(--space-md);
		filter: drop-shadow(1px 0 0 var(--color-black)) drop-shadow(-1px 0 0 var(--color-black))
			drop-shadow(0 1px 0 var(--color-black)) drop-shadow(0 -1px 0 var(--color-black));
	}

	.arrow-outline .arrow {
		position: static;
		display: block;
	}

	/* Hover or keyboard focus: the photo zooms a little, the arrow nudges right */
	.card:hover :is(img, video),
	.card:focus-visible :is(img, video) {
		transform: scale(1.05);
	}

	.card:hover .arrow,
	.card:focus-visible .arrow {
		transform: translateX(var(--space-xs));
	}

	/* The title lifts a little on hover; the whole card gives slightly when
	   pressed, like a button */
	.card-title {
		transition: translate var(--duration) var(--ease-out);
	}

	.card:hover .card-title,
	.card:focus-visible .card-title {
		translate: 0 calc(var(--space-xs) * -0.5);
	}

	.card {
		transition: scale 0.15s var(--ease-out);
	}

	.card:active {
		scale: 0.985;
	}

	.card:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: 3px;
	}

	.empty {
		padding: var(--space-lg) var(--page-gutter) var(--space-2xl);
		font-size: var(--text-lg);
		color: var(--color-text); /* the faded grey is too faint to read here */
	}

	@media (prefers-reduced-motion: reduce) {
		.active-label {
			animation: none;
		}

		.underline path {
			animation: none;
			stroke-dashoffset: 0;
		}

		.card img,
		.card video,
		.arrow,
		.filter {
			transition: none;
		}

		.card:hover :is(img, video),
		.card:focus-visible :is(img, video),
		.card:hover .arrow,
		.card:focus-visible .arrow {
			transform: none;
		}

		.filter,
		.card,
		.card-title {
			transition: none;
		}

		.filter:not([aria-current]):hover,
		.card:hover .card-title,
		.card:focus-visible .card-title,
		.card:active {
			translate: none;
			scale: none;
		}
	}

	/* Phones: same layout as desktop (filters under each other on the left,
	   big name on the right), just smaller; the cards go to one column */
	@media (max-width: 700px) {
		.top {
			gap: var(--space-md);
			padding: var(--space-lg) var(--space-md) var(--space-md);
		}

		.filter {
			font-size: var(--text-sm);
			white-space: nowrap;
		}

		/* Long names (CAMPAIGN, MAGAZINE) may break rather than push the
		   filters off screen */
		/* Smaller here, so the faded grey would be too faint to read on the
		   grey background: black instead */
		.active-label {
			min-width: 0;
			font-size: var(--text-lg);
			overflow-wrap: anywhere;
			color: var(--color-text);
		}

		.grid {
			grid-template-columns: 1fr;
			padding: 0 var(--space-md) var(--space-xl);
		}

		.empty {
			padding-inline: var(--space-md);
		}
	}
</style>
