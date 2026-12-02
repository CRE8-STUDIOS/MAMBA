<!--
  Project grid with type filters, shared by /work/modelling and
  /work/content-creation. Filters are links that set ?type=…, so a filtered
  view can be shared; "All" links back to the page without a param.
  Top: the filters on the left, the active filter's name very big on the
  right. Below: the projects as portrait cards, two per row.
-->

<script>
	import { page } from '$app/state';
	import { reveal } from '#lib/reveal.js';

	let { title, data } = $props();

	const labels = {
		brand: 'Brands',
		campaign: 'Campaign',
		runway: 'Runway',
		magazine: 'Magazine',
		concept: 'Concepts'
	};

	// Name shown big on the right: the active filter, or ALL
	const activeLabel = $derived(data.type ? labels[data.type] : 'All');

	// The filter links: All first, then this category's types
	const filters = $derived([
		{ href: page.url.pathname, label: 'All', current: !data.type },
		...data.types.map((type) => ({
			href: `?type=${type}`,
			label: labels[type],
			current: data.type === type
		}))
	]);

	// Unique id for the underline's SVG filter, so it can't clash with another
	const uid = $props.id();
	const filterId = `scribble-${uid}`;
</script>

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

	<p class="active-label font-graffiti" aria-hidden="true">{activeLabel}</p>
</div>

{#if data.projects.length}
	<ul class="grid">
		{#each data.projects as project, i (project.id)}
			<li>
				<!-- The whole card is the link; neighbours fade in one after the other -->
				<a class="card" href={project.url} use:reveal={(i % 2) * 120}>
					{#if project.cover_image_url}
						<!-- Decorative: the title is the link text -->
						<img src={project.cover_image_url} alt="" loading="lazy" decoding="async" />
					{/if}
					<h2 class="card-title font-graffiti">{project.title}</h2>
					<span class="arrow" aria-hidden="true"></span>
				</a>
			</li>
		{/each}
	</ul>
{:else}
	<p class="empty font-graffiti">Nothing here yet</p>
{/if}

<style>
	/* ---- Top: filters left, big active name right ---- */
	.top {
		display: flex;
		justify-content: space-between;
		align-items: start;
		gap: var(--space-lg);
		padding: var(--space-lg) var(--page-gutter);
		background-color: var(--color-bg);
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
		transition: opacity var(--duration) var(--ease-out);
	}

	.filter:not([aria-current]):hover {
		opacity: 0.55;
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
	.active-label {
		font-size: var(--text-3xl);
		line-height: var(--leading-tight);
		text-align: right;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	/* ---- Grid: two portrait cards per row ---- */
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-md);
		padding: 0 var(--page-gutter) var(--space-2xl);
		background-color: var(--color-bg);
	}

	/* Fixed 3:4 shape, so nothing jumps while the photos load */
	.card {
		position: relative;
		display: block;
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background-color: var(--color-surface);
	}

	.card img {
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
		color: var(--color-text);
	}

	/* Round outlined button with the arrow; the light fill keeps it readable
	   on dark photos (0.6 white: no token for this) */
	.arrow {
		position: absolute;
		right: var(--space-md);
		bottom: var(--space-md);
		width: var(--space-xl);
		aspect-ratio: 1;
		border: 2px solid var(--color-text);
		border-radius: 50%;
		background-color: rgb(255 255 255 / 0.6);
		transition: transform var(--duration) var(--ease-out);
	}

	.arrow::after {
		content: '';
		position: absolute;
		inset: 30%;
		background-color: var(--color-text);
		mask: url('/icons/arrow-right.svg') center / contain no-repeat;
	}

	/* Hover or keyboard focus: the photo zooms a little, the arrow nudges right */
	.card:hover img,
	.card:focus-visible img {
		transform: scale(1.05);
	}

	.card:hover .arrow,
	.card:focus-visible .arrow {
		transform: translateX(var(--space-xs));
	}

	.card:focus-visible {
		outline: 3px solid var(--color-accent);
		outline-offset: 3px;
	}

	.empty {
		padding: var(--space-lg) var(--page-gutter) var(--space-2xl);
		font-size: var(--text-lg);
		color: var(--color-text-muted);
	}

	@media (prefers-reduced-motion: reduce) {
		.underline path {
			animation: none;
			stroke-dashoffset: 0;
		}

		.card img,
		.arrow,
		.filter {
			transition: none;
		}

		.card:hover img,
		.card:focus-visible img,
		.card:hover .arrow,
		.card:focus-visible .arrow {
			transform: none;
		}
	}

	/* Phones: one column, the filters become a row you can swipe, the big
	   name gets smaller and sits above them */
	@media (max-width: 700px) {
		.top {
			flex-direction: column-reverse;
			gap: var(--space-sm);
			padding: var(--space-lg) var(--space-md) var(--space-md);
		}

		.filters {
			width: 100%;
			overflow-x: auto;
			scrollbar-width: none;
		}

		.filters ul {
			flex-direction: row;
			gap: var(--space-md);
			padding-bottom: var(--space-xs); /* room for the underline */
		}

		.filter {
			font-size: var(--text-md);
			white-space: nowrap;
		}

		.active-label {
			font-size: var(--text-2xl);
			text-align: left;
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
