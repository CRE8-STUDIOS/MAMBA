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
	import { autoplay } from '#lib/video.js';

	// project: the database row (title, description, colours).
	// hero and media: the hero and the gallery, prepared in loadProjectDetail()
	// (photos with src + srcset in several sizes, videos as { video }).
	let { project, hero, media } = $props();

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

	// First gallery item goes next to the description, the rest below
	const first = $derived(media[0]);
	const rest = $derived(media.slice(1));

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

<!-- One photo or video from the gallery. Photos come in several sizes: the
     browser picks by `sizes` (half the screen, or all of it on phones and for
     the wide last one). Videos play muted on a loop like a moving photo, only
     while on screen (see #lib/video.js); `playsinline` keeps iPhones from
     opening them full screen. -->
{#snippet galleryItem(item, wide = false, delay = 0)}
	<!-- Fades up into place as you scroll to it -->
	<div class="frame" class:wide use:reveal={delay}>
		{#if item.video}
			<video
				src={item.video}
				aria-label={item.alt || undefined}
				controls
				muted
				loop
				playsinline
				preload="none"
				use:autoplay
			></video>
		{:else if item.src}
			<img
				src={item.src}
				srcset={item.srcset}
				sizes={wide ? '100vw' : '(max-width: 700px) 100vw, 50vw'}
				alt={item.alt}
				loading="lazy"
				decoding="async"
				use:imageFade
			/>
		{/if}
	</div>
{/snippet}

<article>
	<!-- The header shows "MAMBA × brand"; the project title is for screen readers -->
	<h1 class="visually-hidden">{project.title}</h1>

	<!-- The hero is the first thing you see, so it loads straight away and
	     without a fade (fading would make the page feel slower) -->
	{#if hero?.video || hero?.src}
		<div class="hero">
			{#if hero.video}
				<video
					src={hero.video}
					poster={hero.poster}
					aria-label={project.title}
					controls
					muted
					loop
					playsinline
					preload="none"
					use:autoplay
				></video>
			{:else}
				<img
					src={hero.src}
					srcset={hero.srcset}
					sizes="100vw"
					alt={project.title}
					fetchpriority="high"
				/>
			{/if}
		</div>
	{/if}

	{#if first || paragraphs.length}
		<div class="intro">
			{#if first}{@render galleryItem(first)}{/if}
			{#if paragraphs.length}
				<div class="description" use:reveal={120}>
					{#each paragraphs as text, i (i)}<p>{text}</p>{/each}
				</div>
			{/if}
		</div>
	{/if}

	{#if rest.length}
		<div class="gallery">
			{#each rest as item, i (item.id)}
				<!-- With an odd number, the last one gets the whole row -->
				<!-- Second photo of each pair fades in a moment after the first -->
				{@render galleryItem(item, rest.length % 2 === 1 && i === rest.length - 1, (i % 2) * 120)}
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
		margin: calc((var(--pad-top) + 85px) * -1) calc(var(--pad-x) * -1) 0;
		overflow: hidden;
		background-color: var(--color-surface);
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
