<!--
  Site header on every page: MAMBA logo, the scribble menu button and the menu
  card (Digitals, Portfolio, Work). On the home page it floats over the
  hero in white with the logo in the top-left corner; everywhere else it's black in the normal page flow.
  On Portfolio and the Work pages the logo is the page title, centred, with
  the section name under it in red graffiti (see `lockup` below). On a project
  detail page it reads "MAMBA × brand".
  The Work pages have a back button on the left (hidden while the menu is open). Over a photo (/work,
  project detail) it gets a shadow from the top in the background colour.
-->

<script>
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { paintMenu } from '#lib/spray.js';
	import { soundOn, setSoundOn, spray } from '#lib/sound.js';

	let { menuCharacter } = $props();

	let isOpen = $state(false);

	// Portfolio sound effects on or off (the switch in the menu). Read from the browser
	// after the page has loaded, because the server can't know the choice.
	let sound = $state(true);
	onMount(() => (sound = soundOn()));

	function toggleSound() {
		sound = !sound;
		setSoundOn(sound);
		if (sound) spray(0.25, 0.08); // a tiny hiss, so you hear it's on
	}
	let button = $state();
	let menu = $state();
	let canvas = $state();
	let links = $state([]);
	let painter = $state();

	const navItems = [
		{ href: '/digitals', label: 'Digitals' },
		{ href: '/portfolio', label: 'Portfolio' },
		{ href: '/work', label: 'Work' }
	];

	const isHome = $derived(page.route.id === '/');

	// Portfolio is the only page with sound, so the sound switch only shows there
	const isPortfolio = $derived(page.route.id === '/portfolio');

	// Pages where the logo is the page title, centred in the header.
	// `small`: a small line under MAMBA (the Work section you're in),
	// `graffiti`: the red graffiti word under that.
	const lockups = {
		'/portfolio': { graffiti: 'Portfolio' },
		'/work': { graffiti: 'Work' },
		'/work/modelling': { small: 'Modelling', graffiti: 'Work' },
		'/work/content-creation': { small: 'Content creation', graffiti: 'Work' }
	};

	// Project detail pages show "MAMBA × brand" instead. The project comes from
	// the page's own load (page.data), so the header doesn't fetch anything.
	const isDetail = $derived(
		page.route.id?.startsWith('/work/') && page.route.id.endsWith('/[slug]')
	);
	const brand = $derived.by(() => {
		const project = isDetail ? page.data.project : null;
		if (!project?.brand_logo_url && !project?.brand_name) return null;
		return { logo: project.brand_logo_url, name: project.brand_name ?? '' };
	});

	const lockup = $derived(lockups[page.route.id] ?? null);
	// Only the Work pages have a back button (they go a few levels deep)
	const isWork = $derived(page.route.id?.startsWith('/work') ?? false);

	// Logo in the middle: pages with a lockup, and every Work page (also its
	// 404 page), so the logo never sits under the back button on the left
	const isCentered = $derived(!!lockup || !!brand || isWork);

	// Pages where the header sits on top of a photo: /work and the detail pages
	const isOverPhoto = $derived(page.route.id === '/work' || isDetail);

	// Back button: always one level up in the URL, e.g. a project
	// (/work/modelling/x) → its overview (/work/modelling) → the choice page
	// (/work) → home.
	const parentPath = $derived(page.url.pathname.replace(/\/[^/]+\/?$/, '') || '/');

	// The filter you had on the page you came from (e.g. "?type=runway").
	// Kept when that page is the one the back button leads to, so going back
	// from a project lands on the overview with the same filter on.
	let fromSearch = $state('');
	const backHref = $derived(parentPath + fromSearch);

	// Close the menu after moving to another page, so it isn't still open there.
	// `from` is empty on the first page you open.
	afterNavigate(({ from, to }) => {
		isOpen = false;
		const parent = to?.url.pathname.replace(/\/[^/]+\/?$/, '') || '/';
		fromSearch = from && from.url.pathname === parent ? from.url.search : '';
	});

	// Spray the menu words each time the menu opens. The cleanup cancels a
	// running animation when it closes, so nothing runs while it's closed.
	$effect(() => {
		if (!isOpen) return;
		return paintMenu({
			canvas,
			card: menu,
			links,
			painter,
			reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches
		});
	});

	// Escape closes the menu and puts focus back on the button.
	function onKeydown(event) {
		if (isOpen && event.key === 'Escape') {
			isOpen = false;
			button.focus();
		}
	}

	// A click anywhere outside the card and the button closes the menu.
	// composedPath() is the list of elements the click passed through.
	function onWindowClick(event) {
		const path = event.composedPath();
		if (isOpen && !path.includes(menu) && !path.includes(button)) {
			isOpen = false;
		}
	}
</script>

<svelte:window onkeydown={onKeydown} onclick={onWindowClick} />

<header class:home={isHome} class:centered={isCentered} class:over-photo={isOverPhoto}>
	{#if isWork && !isOpen}
		<!-- Scribbled arrow pointing left, in the style of the menu icon -->
		<a class="back" href={backHref} aria-label="Back">
			<span class="back-icon" aria-hidden="true"></span>
		</a>
	{/if}

	<div class="lockup">
		<a class="logo font-display" href="/">
			<span class="logo-word">MAMBA</span>
		</a>

		{#if brand}
			<!-- MAMBA × brand: the brand's logo, or its name when there is no logo.
			     On phones this part hangs under MAMBA instead (see the CSS). -->
			<span class="brand">
				<span class="times font-display" aria-hidden="true">×</span>
				{#if brand.logo}
					<img class="brand-logo" src={brand.logo} alt={brand.name} />
				{:else}
					<span class="brand-name font-display">{brand.name}</span>
				{/if}
			</span>
		{/if}

		{#if lockup}
			<!-- Hangs under MAMBA, so the logo stays level with the menu button -->
			<span class="logo-subtitle">
				{#if lockup.small}<span class="subtitle-small">{lockup.small}</span>{/if}
				<span class="subtitle-graffiti font-graffiti">{lockup.graffiti}</span>
			</span>
		{/if}
	</div>

	<button
		bind:this={button}
		class="toggle"
		class:open={isOpen}
		type="button"
		aria-label={isOpen ? 'Close menu' : 'Open menu'}
		aria-expanded={isOpen}
		aria-controls="main-nav"
		onclick={() => (isOpen = !isOpen)}
	>
		<!-- All three lines stay in place; CSS sprays them on and off (see .icon) -->
		<span class="icon burger"></span>
		<span class="icon close close-1"></span>
		<span class="icon close close-2"></span>
	</button>

	<!-- Without JavaScript the menu button can't open the card: the links
	     show as a plain row instead, and the button is hidden -->
	<noscript>
		<nav class="noscript-nav" aria-label="Main">
			{#each navItems as item (item.href)}
				<a class="font-graffiti" href={item.href}>{item.label}</a>
			{/each}
		</nav>
		<!-- Doubled class: as specific as the component's own (scoped) rules,
		     and this comes later in the page, so it wins -->
		<style>
			.toggle.toggle,
			.menu.menu {
				display: none;
			}
		</style>
	</noscript>

	<nav bind:this={menu} id="main-nav" class="menu" class:open={isOpen}>
		<!-- Paint drips under the words, drawn by paintMenu() in #lib/spray.js -->
		<canvas bind:this={canvas} class="paint" aria-hidden="true"></canvas>

		<!-- Real links from the start; only the way they appear is animated -->
		<ul>
			{#each navItems as item, i (item.href)}
				<li><a bind:this={links[i]} class="font-graffiti" href={item.href}>{item.label}</a></li>
			{/each}
		</ul>

		<!-- Switch for the Portfolio sound effects (spray hiss, page flips);
		     only there, since that's the only page with sound. Remembered. -->
		{#if isPortfolio}
			<button class="sound-toggle" type="button" aria-pressed={sound} onclick={toggleSound}>
				Sound {sound ? 'on' : 'off'}
			</button>
		{/if}

		<!-- The spray-painting character goes here later. paintMenu() moves this
		     along the nozzle path (getNozzlePath in #lib/spray.js) while the words
		     are sprayed. Image from profile.menu_character_url; empty = nothing. -->
		<div bind:this={painter} class="menu__painter" aria-hidden="true">
			{#if menuCharacter}
				<img src={menuCharacter} alt="" />
			{/if}
		</div>
	</nav>
</header>

<style>
	/* Pixel offsets below are taken from the Figma frame (1440px); there are no
	   tokens for them. */
	/* The row is centred on the menu lines: 85px tall, so its middle is at
	   42.5px, the same as the middle of the menu button (top 21px + 43px / 2).
	   No top/bottom padding, so only the row height decides where the middle is.
	   This keeps the logo level with the menu on every page. */
	header {
		position: relative;
		z-index: 10;
		display: flex;
		align-items: center;
		min-height: 85px;
		padding: 0 29px;
		color: var(--color-text);
	}

	/* Back button on the left, level with the menu button (same 10px padding
	   for a bigger tap target, icon at the 29px page edge). The scribbled
	   arrow from the project cards, turned to point left; drawn as a mask so
	   it takes the text colour. */
	.back {
		position: absolute;
		z-index: 1;
		top: 50%;
		left: 19px;
		padding: 10px;
		translate: 0 -50%;
	}

	/* Hover: the arrow nudges left, the way it'll take you */
	.back-icon {
		transition: translate var(--duration) var(--ease-out);
	}

	.back:hover .back-icon,
	.back:focus-visible .back-icon {
		translate: calc(var(--space-xs) * -0.5) 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.back-icon {
			transition: none;
		}
	}

	.back-icon {
		display: block;
		width: var(--space-lg);
		aspect-ratio: 1;
		background-color: currentColor;
		mask: url('/icons/arrow-right.svg') center / contain no-repeat;
		scale: -1 1;
	}

	/* Over a photo: a shadow from the top in the page's background colour,
	   fading out downwards, so the logo, back and menu buttons stay readable.
	   Behind the header's content (the header is its own stacking layer, so
	   -1 still stays above the page). 170px: about twice the header height. */
	header.over-photo::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		z-index: -1;
		height: 170px;
		background: linear-gradient(var(--color-bg), transparent);
		pointer-events: none;
	}

	/* Home: float over the hero video in white */
	header.home {
		position: absolute;
		inset: 0 0 auto;
		color: var(--color-text-inverse);
	}

	/* Logo plus whatever goes with it (subtitle or brand), in one row */
	.lockup {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		font-size: var(--text-logo);
		line-height: var(--leading-tight);
	}

	.logo {
		display: block;
	}

	/* Trims the font's empty space above the capitals and below the baseline,
	   so the box is just the letters and centring it centres what you see */
	.logo-word {
		display: block;
		text-box: trim-both cap alphabetic;
	}

	/* Portfolio and Work: the logo is the page title, in the middle of the
	   header. The menu button keeps its own spot on the right. */
	header.centered {
		justify-content: center;
	}

	/* The subtitle under the logo. It hangs below the word so MAMBA stays level
	   with the menu, centred under it. 6px gap from the Figma frame. */
	.logo-subtitle {
		position: absolute;
		top: calc(100% + 6px);
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
		line-height: 1;
		white-space: nowrap;
	}

	/* The Work section you're in (MODELLING, CONTENT CREATION), small, in
	   black graffiti above the red WORK */
	.subtitle-small {
		font-family: var(--font-graffiti);
		font-size: var(--text-body);
		text-transform: uppercase;
	}

	/* Section name in red graffiti, like the menu words */
	.subtitle-graffiti {
		font-size: var(--text-sm);
		color: var(--color-accent);
	}

	/* Detail pages: "×" and the brand next to the logo, at its size */
	.brand {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		min-width: 0;
	}

	.times,
	.brand-name {
		text-box: trim-both cap alphabetic;
	}

	/* Long brand names are cut off with "…" instead of wrapping */
	.brand-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* Brand logos come in any shape: fit them to the height of the MAMBA
	   letters (about 0.75em of this font) and never wider than a third of
	   the screen */
	.brand-logo {
		height: 0.75em;
		width: auto;
		max-width: 33vw;
		object-fit: contain;
	}

	/* ---- Spray paint mask, shared by the menu words and the menu icon ----
	   --reveal is how far the paint has got, left→right: 0% = nothing, 140% =
	   fully painted (past 100% so the faded edge is gone). It's registered so CSS
	   can transition it (the icon); paintMenu() sets it directly on the words.
	   Three layers: solid paint up to the edge, plus random speckles (an SVG noise
	   pattern) that only show in a band at the edge (speckles ∩ band), which
	   gives the ragged spray edge. Defined on each element so var(--reveal) is
	   that element's own value. */
	@property --reveal {
		syntax: '<percentage>';
		inherits: false;
		initial-value: 140%;
	}

	.menu a,
	.icon {
		--spray-mask:
			linear-gradient(90deg, #000 calc(var(--reveal) - 22%), transparent calc(var(--reveal) - 12%)),
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2 0 0 0 -1'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='discrete' tableValues='0 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='64' height='64' filter='url(%23n)'/%3E%3C/svg%3E"),
			linear-gradient(
				90deg,
				transparent calc(var(--reveal) - 22%),
				#000 calc(var(--reveal) - 15%),
				transparent var(--reveal)
			);
	}

	/* The SVG files are drawn as masks so they take the text colour (white or black),
	   combined with the spray mask: icon ∩ (paint ∪ (speckles ∩ band)).
	   Sizes match the SVGs, which include a few px of padding for the scribble filter. */
	.icon {
		display: block;
		background-color: currentColor;
		mask-image: var(--icon), var(--spray-mask);
		mask-size:
			100% 100%,
			100% 100%,
			64px 64px,
			100% 100%;
		mask-repeat: no-repeat, no-repeat, repeat, no-repeat;
		mask-composite: intersect, add, intersect;
	}

	/* Open: the hamburger is wiped away, then the X is sprayed on line by line.
	   Close: the X is wiped, then the hamburger sprays back. Each state sets the
	   timing of the transition into it. Visibility switches with the paint, so the
	   inactive icon is really gone even where the spray mask isn't supported.
	   (Fixed ms: no tokens this short.) */
	.burger {
		--icon: url('/icons/menu.svg');
		width: 79px;
		height: 23px;
		transition:
			--reveal 220ms var(--ease-out) 200ms,
			visibility 0s 200ms;
	}

	.toggle.open .burger {
		--reveal: 0%;
		visibility: hidden;
		transition:
			--reveal 220ms var(--ease-out),
			visibility 0s 220ms;
	}

	/* The card is dark on every page, so the X is always white. It sits 24px
	   further in than the hamburger so it has room from the card's corner. */
	.close {
		--reveal: 0%;
		position: absolute;
		top: calc(50% + var(--space-md));
		left: calc(50% - var(--space-md));
		width: 87px;
		height: 13px;
		background-color: var(--color-white);
		visibility: hidden;
		transition:
			--reveal 220ms var(--ease-out),
			visibility 0s 220ms;
	}

	.toggle.open .close {
		--reveal: 140%;
		visibility: visible;
	}

	.toggle.open .close-1 {
		transition:
			--reveal 220ms var(--ease-out) 200ms,
			visibility 0s 200ms;
	}

	.toggle.open .close-2 {
		transition:
			--reveal 220ms var(--ease-out) 320ms,
			visibility 0s 320ms;
	}

	@media (prefers-reduced-motion: reduce) {
		.icon {
			transition: none;
		}
	}

	.close-1 {
		--icon: url('/icons/close-line-1.svg');
		transform: translate(-50%, -50%) rotate(13.7deg);
	}

	.close-2 {
		--icon: url('/icons/close-line-2.svg');
		transform: translate(-50%, -50%) rotate(-13.7deg);
	}

	/* The 10px padding makes a bigger tap target without moving the icon off its
	   Figma spot (lines at top 35px, right 29px). Sits above the menu card. */
	.toggle {
		position: absolute;
		z-index: 1;
		top: 21px;
		right: 15px;
		display: grid;
		place-items: center;
		min-width: 99px;
		min-height: 43px;
		padding: 10px;
	}

	/* Menu card. It appears at once on open (spraying the words is the animation)
	   and fades out in 200ms on close (fixed value: no duration token is this
	   short). Visibility switches after the fade so the links can't be tabbed to
	   while it's closed. */
	.menu {
		position: absolute;
		top: 28px;
		right: 25px;
		width: 394px;
		height: 328px;
		padding: var(--space-xl) var(--space-lg);
		isolation: isolate; /* keeps the ::before background behind the links */
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 200ms var(--ease-out),
			visibility 0s linear 200ms;
	}

	.menu.open {
		opacity: 1;
		visibility: visible;
		transition: none;
	}

	/* The card itself, as a background layer so its rough edge never clips the
	   words or (later) the painter character.
	   Textured glass: the page behind is blurred (backdrop-filter), tinted with the
	   Figma black at 0.62, with a fine grain on top (SVG noise).
	   Graffiti edge: the mask is the card shape run through the same "texture"
	   filter as the Figma menu icons (noise displacement, scale 8), so the border
	   is rough like the scribble lines instead of a clean rounded rectangle. */
	.menu::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background-color: rgb(0 0 0 / 0.62);
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E");
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='394' height='328' viewBox='0 0 394 328' preserveAspectRatio='none'%3E%3Cfilter id='t' x='-5%25' y='-5%25' width='110%25' height='110%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.25' numOctaves='3' seed='5633'/%3E%3CfeDisplacementMap in='SourceGraphic' scale='8' xChannelSelector='R' yChannelSelector='G'/%3E%3C/filter%3E%3Crect x='5' y='5' width='384' height='318' rx='10' filter='url(%23t)'/%3E%3C/svg%3E")
			no-repeat 0 0 / 100% 100%;
	}

	/* Covers the card; paintMenu() sets its pixel size for sharp retina drawing */
	.paint {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	/* Keep the links above the canvas */
	.menu ul {
		position: relative;
	}

	/* Sound switch: small, in the bottom-left corner of the card, like a
	   footnote under the big words */
	.sound-toggle {
		position: absolute;
		left: var(--space-lg);
		bottom: var(--space-md);
		font-size: var(--text-body);
		letter-spacing: var(--tracking-body);
		text-transform: uppercase;
		color: var(--color-white);
		opacity: 0.7;
		transition: opacity var(--duration) var(--ease-out);
	}

	.sound-toggle:hover {
		opacity: 1;
	}

	/* Words use the spray mask; paintMenu() moves --reveal behind the nozzle.
	   Without JS it stays at 140%, so the word is simply visible. */
	.menu a {
		display: inline-block;
		font-size: var(--text-xl);
		line-height: 1.2;
		text-transform: uppercase;
		color: var(--color-white);
		mask-image: var(--spray-mask);
		mask-size:
			100% 100%,
			64px 64px,
			100% 100%;
		mask-composite: add, intersect;
		transition: color var(--duration) var(--ease-out);
	}

	.menu a:hover,
	.menu a:focus-visible {
		color: var(--color-accent);
	}

	/* No-JavaScript menu: the three links in a row where the menu button
	   would be, at the same 29px from the edge */
	.noscript-nav {
		position: absolute;
		top: 50%;
		right: 29px;
		display: flex;
		gap: var(--space-sm);
		font-size: var(--text-body);
		text-transform: uppercase;
		translate: 0 -50%;
	}

	/* Placeholder for the painter: a point at the nozzle (moved with transform by
	   paintMenu). The character image is centred on that point for now. */
	.menu__painter {
		position: absolute;
		top: 0;
		left: 0;
		pointer-events: none;
	}

	.menu__painter img {
		transform: translate(-50%, -50%);
	}

	@media (max-width: 900px) {
		/* Phones and iPads: "MAMBA × brand" doesn't fit in one row next to
		   the buttons, so the "× brand" part hangs under MAMBA, small, like
		   MODELLING on the grids. Long names get "…" instead of running into
		   the buttons. */
		.brand {
			position: absolute;
			top: calc(100% + 6px);
			left: 50%;
			transform: translateX(-50%);
			display: flex;
			align-items: center;
			gap: var(--space-xs);
			max-width: calc(100vw - 2 * var(--space-md));
			font-size: var(--text-body);
		}

		.brand-logo {
			max-width: none;
			height: 1.25em;
		}
	}

	/* Phones: the card becomes a full-screen menu */
	@media (max-width: 600px) {
		/* No-JavaScript menu: no room next to the centred logo, so the links
		   sit in a bar along the bottom of the screen */
		.noscript-nav {
			position: fixed;
			inset: auto 0 0;
			justify-content: center;
			gap: var(--space-lg);
			padding: var(--space-sm);
			background-color: var(--color-bg);
			translate: none;
		}

		/* A centred logo scales with the screen (no token for this): about
		   22px on a 360px phone up to the normal 36px, so MAMBA (a very wide
		   font) always keeps a gap to the back and menu buttons */
		header.centered .lockup {
			font-size: clamp(1.25rem, 6vw, var(--text-logo));
		}

		.menu {
			position: fixed;
			inset: 0;
			width: auto;
			height: auto;
		}

		/* The words as one block in the middle of the screen, each word
		   lined up on the left of that block */
		.menu {
			display: flex;
			align-items: center;
			justify-content: center;
		}

		/* Full screen: no rough edge, the screen edge is the border */
		.menu::before {
			mask: none;
		}

		.menu a {
			font-size: var(--text-2xl);
		}
	}
</style>
