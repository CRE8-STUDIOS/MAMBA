<!--
  Project detail layout, shared by /work/modelling/[slug] and
  /work/content-creation/[slug] so it's only built once.
  The whole page (header and menu button included) takes the project's
  theme_color, with black or white text depending on how dark it is.
  Layout: a big landscape hero, the first gallery item next to the
  description, then the rest of the gallery two per row.
-->

<script>
	import { isHex, isDark } from '#lib/color.js';
	import { reveal, imageFade } from '#lib/reveal.js';

	let { project } = $props();

	// Page colours from theme_color. They go in a <style> in <head> that
	// overrides the site's colour tokens, so the body background, the header
	// and the menu button all follow. Svelte removes it when you leave the page.
	// isHex() double-checks the value before it goes into CSS.
	const theme = $derived.by(() => {
		if (!isHex(project.theme_color)) return '';
		const text = isDark(project.theme_color) ? 'var(--color-white)' : 'var(--color-black)';
		return `:root {
			--color-bg: ${project.theme_color};
			--color-text: ${text};
			--color-surface: color-mix(in srgb, ${project.theme_color}, ${text} 10%);
		}`;
	});

	// Hero: hero_url, or the cover photo when there is none
	const hero = $derived(
		project.hero_url
			? { src: project.hero_url, video: project.hero_type === 'video' }
			: { src: project.cover_image_url, video: false }
	);

	// First gallery item goes next to the description, the rest below
	const first = $derived(project.project_images[0]);
	const rest = $derived(project.project_images.slice(1));

	// Anything under the hero? Then the hero shows a scroll hint
	const hasMore = $derived(project.project_images.length > 0 || !!project.description?.trim());

	// The description as paragraphs, split on blank lines
	const paragraphs = $derived(
		(project.description ?? '')
			.split(/\n\s*\n/)
			.map((text) => text.trim())
			.filter(Boolean)
	);

	// Page title and a short description for search results and link previews
	const pageTitle = $derived(
		[project.title, project.brand_name].filter(Boolean).join(' × ') + ' · MAMBA'
	);
	const metaDescription = $derived(
		paragraphs[0]?.length > 155 ? paragraphs[0].slice(0, 152) + '…' : (paragraphs[0] ?? '')
	);
</script>

<svelte:head>
	<title>{pageTitle}</title>
	{#if metaDescription}<meta name="description" content={metaDescription} />{/if}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- only a checked #rrggbb goes in -->
	{@html `<style>${theme}</style>`}
</svelte:head>

<!-- One photo or video from the gallery. Videos play muted on a loop, like a
     moving photo; `playsinline` keeps iPhones from opening them full screen. -->
{#snippet media(item, extraClass = '', delay = 0)}
	<!-- Fades up into place as you scroll to it -->
	<div class="frame {extraClass}" use:reveal={delay}>
		{#if item.media_type === 'video'}
			<video src={item.image_url} autoplay muted loop playsinline preload="metadata"></video>
		{:else}
			<img src={item.image_url} alt={item.alt_text} loading="lazy" decoding="async" use:imageFade />
		{/if}
	</div>
{/snippet}

<article>
	<!-- The header shows "MAMBA × brand"; the project title is for screen readers -->
	<h1 class="visually-hidden">{project.title}</h1>

	{#if hero.src}
		<div class="hero">
			{#if hero.video}
				<video src={hero.src} poster={project.cover_image_url} autoplay muted loop playsinline
				></video>
			{:else}
				<img src={hero.src} alt="" fetchpriority="high" decoding="async" use:imageFade />
			{/if}

			{#if hasMore}
				<!-- Shows there's more below the hero; jumps there when clicked -->
				<a class="scroll-hint" href="#more">
					<span class="scroll-text font-graffiti">Scroll</span>
					<span class="scroll-arrow" aria-hidden="true"></span>
				</a>
			{/if}
		</div>
	{/if}

	{#if first || paragraphs.length}
		<div class="intro" id="more">
			{#if first}{@render media(first)}{/if}
			{#if paragraphs.length}
				<div class="description" use:reveal={120}>
					{#each paragraphs as text, i (i)}<p>{text}</p>{/each}
				</div>
			{/if}
		</div>
	{/if}

	{#if rest.length}
		<!-- Without an intro row, the scroll hint jumps to the gallery -->
		<div class="gallery" id={first || paragraphs.length ? undefined : 'more'}>
			{#each rest as item, i (item.id)}
				<!-- With an odd number, the last one gets the whole row -->
				<!-- Second photo of each pair fades in a moment after the first -->
				{@render media(
					item,
					rest.length % 2 === 1 && i === rest.length - 1 ? 'wide' : '',
					(i % 2) * 120
				)}
			{/each}
		</div>
	{/if}
</article>

<style>
	/* --pad-top / --pad-x are the page padding; the hero uses them to
	   stretch past it */
	article {
		--pad-top: var(--space-lg);
		--pad-x: var(--page-gutter);
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
		padding: var(--pad-top) var(--pad-x) var(--space-2xl);
	}

	/* Landscape hero edge to edge: it stretches past the page padding on
	   both sides and runs up behind the header (85px = header height), which
	   has no background, so the logo and menu sit on top of the photo */
	.hero {
		aspect-ratio: 16 / 9;
		min-height: 60svh;
		max-height: 100svh; /* never taller than the screen, so the scroll hint shows */
		margin: calc((var(--pad-top) + 85px) * -1) calc(var(--pad-x) * -1) 0;
		overflow: hidden;
		background-color: var(--color-surface);
	}

	/* The hero is the frame for the scroll hint */
	.hero {
		position: relative;
	}

	/* "SCROLL" with the scribbled arrow pointing down, at the bottom middle of
	   the hero, in white with a soft shadow so it reads on any photo. The
	   arrow bobs gently so the eye catches it. */
	.scroll-hint {
		position: absolute;
		left: 50%;
		bottom: var(--space-md);
		translate: -50% 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
		color: var(--color-text-inverse);
		filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.5));
	}

	.scroll-text {
		font-size: var(--text-sm);
		line-height: 1;
		text-transform: uppercase;
	}

	.scroll-arrow {
		width: var(--space-lg);
		aspect-ratio: 1;
		background-color: currentColor;
		mask: url('/icons/arrow-right.svg') center / contain no-repeat;
		rotate: 90deg;
		animation: bob 1.6s ease-in-out infinite;
	}

	@keyframes bob {
		50% {
			translate: 0 var(--space-xs);
		}
	}

	.scroll-hint:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 4px;
	}

	/* Scroll down smoothly to the content, unless motion is reduced */
	@media (prefers-reduced-motion: no-preference) {
		:global(html:has(#more)) {
			scroll-behavior: smooth;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scroll-arrow {
			animation: none;
		}
	}

	.hero img,
	.hero video,
	.frame img,
	.frame video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Every gallery item is a portrait in a fixed 3:4 frame, so nothing jumps
	   while it loads */
	.frame {
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background-color: var(--color-surface);
	}

	/* A full-width item would be very tall as a portrait: it goes landscape */
	.frame.wide {
		grid-column: 1 / -1;
		aspect-ratio: 16 / 9;
	}

	/* First item on the left, description on the right, both half width */
	.intro {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-lg);
		align-items: start;
	}

	.description {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
		max-width: 36rem;
		font-family: var(--font-body);
		font-size: var(--text-body);
		line-height: var(--leading-body);
		letter-spacing: var(--tracking-body);
	}

	.gallery {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-md);
	}

	/* Phones: everything in one column, the description under the first photo */
	@media (max-width: 700px) {
		article {
			--pad-top: var(--space-md);
			--pad-x: var(--space-md);
			gap: var(--space-md);
			padding-bottom: var(--space-xl);
		}

		.intro,
		.gallery {
			grid-template-columns: 1fr;
			gap: var(--space-md);
		}
	}
</style>
