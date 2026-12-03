<!--
  Frame for every admin page: the admin's own calm look (light background,
  white cards, rounded fields and buttons, sentence-case labels) in MAMBA's
  fonts, and a "noindex" so search engines skip the admin. The styles only
  apply inside .admin, so they never touch the public site.
-->

<script>
	let { children } = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="admin">
	{@render children()}
</div>

<style>
	/* Admin colours (only used here, so no site tokens for them) */
	.admin {
		--admin-bg: #f4f2ee;
		--admin-card: #ffffff;
		--admin-line: #e4e1db;
		--admin-text: #1b1b1b;
		--admin-muted: #6b6760;
		--admin-soft: #f0ede8;
		--admin-radius: 16px;
		--admin-shadow: 0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px rgb(0 0 0 / 0.05);

		/* flow-root: a card's top margin stays inside, so the background
		   reaches the top of the screen */
		display: flow-root;
		min-height: 100svh;
		background-color: var(--admin-bg);
		color: var(--admin-text);
		font-family: var(--font-body);
		font-size: 1rem;
		letter-spacing: normal;
		line-height: 1.5;
	}

	/* These base styles use :where(), which gives them no weight, so any
	   admin component can adjust them with its own styles */

	/* Page title and the line under it */
	:where(.admin) :global(h1) {
		font-family: var(--font-display);
		font-size: clamp(1.75rem, 4vw, 2.5rem);
		line-height: 1.1;
		text-transform: uppercase;
	}

	:where(.admin) :global(.lead) {
		max-width: 40rem;
		margin-top: 0.4rem;
		color: var(--admin-muted);
	}

	/* A white card around each part of a page */
	:where(.admin) :global(.card) {
		display: grid;
		gap: 1.25rem;
		padding: clamp(1.25rem, 3vw, 2rem);
		border-radius: var(--admin-radius);
		background-color: var(--admin-card);
		box-shadow: var(--admin-shadow);
	}

	:where(.admin) :global(.card h2) {
		font-family: var(--font-body);
		font-size: 1.2rem;
		font-weight: 600;
		line-height: 1.3;
		text-transform: none;
	}

	:where(.admin) :global(.card .lead) {
		margin-top: -0.9rem;
		font-size: 0.95rem;
	}

	/* Fields: a label above, a soft white box below */
	:where(.admin) :global(label) {
		display: grid;
		gap: 0.4rem;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--admin-text);
	}

	:where(.admin)
		:global(:is(input:not([type='checkbox'], [type='file'], [type='color']), textarea, select)) {
		width: 100%;
		padding: 0.7rem 0.9rem;
		border: 1px solid var(--admin-line);
		border-radius: 10px;
		background-color: var(--color-white);
		font: inherit;
		font-size: 1rem;
		font-weight: 400;
		color: var(--admin-text);
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}

	:where(.admin) :global(:is(input, textarea, select)::placeholder) {
		color: #a7a29a;
	}

	:where(.admin) :global(:is(input, textarea, select):focus) {
		border-color: var(--admin-text);
		outline: none;
		box-shadow: 0 0 0 3px rgb(0 0 0 / 0.08);
	}

	:where(.admin) :global(textarea) {
		min-height: 9rem;
		resize: vertical;
	}

	:where(.admin) :global(input[type='checkbox']) {
		width: 1.15rem;
		height: 1.15rem;
		accent-color: var(--admin-text);
	}

	/* Small grey help text under a field */
	:where(.admin) :global(.hint) {
		font-size: 0.875rem;
		font-weight: 400;
		color: var(--admin-muted);
	}

	/* Buttons: black for the main action, white with a line for the others */
	:where(.admin) :global(.button) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		justify-self: start;
		padding: 0.7rem 1.4rem;
		border: 1px solid var(--admin-text);
		border-radius: 999px;
		background-color: var(--admin-text);
		color: var(--color-white);
		font-size: 0.95rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color 0.15s,
			transform 0.1s;
	}

	:where(.admin) :global(.button:hover) {
		background-color: #3a3a3a;
	}

	:where(.admin) :global(.button:active) {
		transform: scale(0.97);
	}

	:where(.admin) :global(.button.quiet) {
		border-color: var(--admin-line);
		background-color: var(--color-white);
		color: var(--admin-text);
	}

	:where(.admin) :global(.button.quiet:hover) {
		border-color: var(--admin-text);
	}

	:where(.admin) :global(.button:disabled) {
		opacity: 0.5;
		cursor: wait;
	}

	:where(.admin) :global(.error) {
		color: var(--color-accent);
	}

	:where(.admin) :global(a.link) {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	/* Layout helpers shared by the admin pages. A page can still override
	   one with its own (scoped) rule. */

	/* Cards and fields under each other */
	:where(.admin) :global(.stack) {
		display: grid;
		gap: 1.5rem;
	}

	/* Fields side by side, as many as fit; .wide for photo tiles, .small for
	   short numbers */
	:where(.admin) :global(.grid) {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 1rem;
	}

	:where(.admin) :global(.grid.wide) {
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 1.5rem;
	}

	:where(.admin) :global(.grid.small) {
		grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
	}

	/* A checkbox with its label next to it */
	:where(.admin) :global(.check) {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	/* A line with something on the left and something on the right */
	:where(.admin) :global(.row) {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	/* The save button stays at the bottom of the screen while you scroll
	   through a long form */
	:where(.admin) :global(.save) {
		position: sticky;
		bottom: 0;
		padding-block: 0.75rem;
		background: linear-gradient(transparent, var(--admin-bg) 40%);
	}
</style>
