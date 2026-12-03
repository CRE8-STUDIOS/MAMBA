<!--
  Project detail layout, shared by /work/modelling/[slug] and
  /work/content-creation/[slug] so it's only built once.
  The whole page (header and menu button included) takes the project's
  theme_color, with black or white text depending on how dark it is.
  Layout: a big landscape hero, then the blocks set in the admin, in their
  order: photos, videos and texts, each half the width (two side by side) or
  the full width.
-->

<script>
	import { isHex, isDark } from '#lib/color.js';
	import { reveal, imageFade } from '#lib/reveal.js';
	import LoopVideo from '#lib/components/LoopVideo.svelte';

	// project: the database row (title, colours).
	// hero and blocks: prepared in loadProjectDetail() (photos with src +
	// srcset in several sizes, videos as { video }, texts as { paragraphs }).
	let { project, hero, blocks } = $props();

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

	// The first paragraph on the page, for search results and link previews
	const intro = $derived(blocks.find((block) => block.paragraphs)?.paragraphs[0] ?? '');

	// Page title and a short description for search results and link previews
	// "Title × Brand", without the brand when the title already says it
	const pageTitle = $derived.by(() => {
		const brand = project.brand_name;
		const named = brand && !project.title.toLowerCase().includes(brand.toLowerCase());
		return (named ? `${project.title} × ${brand}` : project.title) + ' · MAMBA';
	});
	const metaDescription = $derived(intro.length > 155 ? intro.slice(0, 152) + '…' : intro);
</script>

<svelte:head>
	<title>{pageTitle}</title>
	{#if metaDescription}<meta name="description" content={metaDescription} />{/if}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- only a checked #rrggbb goes in -->
	{@html `<style>${theme}</style>`}
</svelte:head>

<!-- One block: a text, a photo or a video. Photos come in several sizes:
     the browser picks by `sizes` (half the screen, or all of it on phones and
     for full-width ones). Videos play silently on a loop like a moving photo,
     only while on screen, with a sound button when set in the admin (see
     LoopVideo). Every block fades up into place as you
     scroll to it. -->
{#snippet block(item, delay)}
	{#if item.paragraphs}
		<div class="text" class:full={item.full} use:reveal={delay}>
			{#each item.paragraphs as text, i (i)}<p>{text}</p>{/each}
		</div>
	{:else}
		<div class="frame" class:full={item.full} use:reveal={delay}>
			{#if item.video}
				<LoopVideo src={item.video} label={item.alt || project.title} sound={item.sound} />
			{:else if item.src}
				<img
					src={item.src}
					srcset={item.srcset}
					sizes={item.full ? '100vw' : '(max-width: 700px) 100vw, 50vw'}
					alt={item.alt}
					loading="lazy"
					decoding="async"
					use:imageFade
				/>
			{/if}
		</div>
	{/if}
{/snippet}

<article>
	<!-- The header shows "MAMBA × brand"; the project title is for screen readers -->
	<h1 class="visually-hidden">{project.title}</h1>

	<!-- The hero is the first thing you see, so it loads straight away and
	     without a fade (fading would make the page feel slower) -->
	{#if hero?.video || hero?.src}
		<div class="hero">
			{#if hero.video}
				<LoopVideo src={hero.video} poster={hero.poster} label={project.title} sound={hero.sound} />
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

	{#if blocks.length}
		<div class="blocks">
			{#each blocks as item, i (item.id)}
				<!-- A half block on the right fades in a moment after its neighbour -->
				{@render block(item, !item.full && i % 2 ? 120 : 0)}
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
	/* Landscape (16:9 of the full width), but at least 60% of the screen
	   high; the photo or video is cropped to fit. A height instead of
	   aspect-ratio + min-height: that pair makes the box wider than the
	   screen on phones (the browser keeps the ratio), so the page could
	   slide sideways. */
	.hero {
		height: max(60svh, 56.25vw);
		margin: calc((var(--pad-top) + 85px) * -1) calc(var(--pad-x) * -1) 0;
		overflow: hidden;
		background-color: var(--color-surface);
	}

	.hero img,
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Two columns: a half block takes one, a full block the whole row */
	.blocks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-lg) var(--space-md);
		align-items: start;
	}

	.full {
		grid-column: 1 / -1;
	}

	/* Half-width photos and videos are portraits in a fixed 3:4 frame, so
	   nothing jumps while they load. Full width as a portrait would be very
	   tall: those go landscape. */
	.frame {
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background-color: var(--color-surface);
	}

	.frame.full {
		aspect-ratio: 16 / 9;
	}

	.text {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
		max-width: 36rem;
		font-family: var(--font-body);
		font-size: var(--text-body);
		line-height: var(--leading-body);
		letter-spacing: var(--tracking-body);
	}

	/* A full-width text stays a readable line length */
	.text.full {
		max-width: 48rem;
	}

	/* Phones: everything in one column, in the same order */
	@media (max-width: 700px) {
		article {
			--pad-top: var(--space-md);
			--pad-x: var(--space-md);
			gap: var(--space-md);
			padding-bottom: var(--space-xl);
		}

		.blocks {
			grid-template-columns: 1fr;
			gap: var(--space-md);
		}

		.frame.full {
			aspect-ratio: 4 / 3;
		}
	}
</style>
