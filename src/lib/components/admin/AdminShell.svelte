<!--
  Frame for every admin page: the admin look for forms (labels, fields,
  buttons, messages) in MAMBA's fonts and colours, and a "noindex" so search
  engines skip the admin. The styles only apply inside .admin, so they never
  touch the public site.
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
	.admin {
		min-height: 100svh;
		padding: var(--space-md);
		background-color: var(--color-bg);
		font-family: var(--font-body);
		letter-spacing: normal;
		line-height: 1.5;
	}

	/* These base styles use :where(), which gives them no weight, so any
	   admin component can adjust them with its own styles */

	/* Fields: a label above, a white box below */
	:where(.admin) :global(label) {
		display: grid;
		gap: var(--space-xs);
		font-size: 0.875rem;
		text-transform: uppercase;
		letter-spacing: var(--tracking-body);
	}

	:where(.admin) :global(:is(input:not([type='checkbox'], [type='file']), textarea, select)) {
		width: 100%;
		padding: 0.6em 0.75em;
		border: 1px solid var(--color-grey-dark);
		border-radius: 4px;
		background-color: var(--color-white);
		font: inherit;
		font-size: 1rem;
		text-transform: none;
		letter-spacing: normal;
		color: var(--color-black);
	}

	:where(.admin) :global(textarea) {
		min-height: 8rem;
		resize: vertical;
	}

	/* Buttons: black, or outlined for the less important ones */
	:where(.admin) :global(.button) {
		justify-self: start;
		padding: 0.65em 1.4em;
		border: 1px solid var(--color-black);
		border-radius: 999px;
		background-color: var(--color-black);
		color: var(--color-white);
		font-size: 0.875rem;
		text-transform: uppercase;
		letter-spacing: var(--tracking-body);
	}

	:where(.admin) :global(.button.quiet) {
		background-color: transparent;
		color: var(--color-black);
	}

	:where(.admin) :global(.button:disabled) {
		opacity: 0.5;
		cursor: wait;
	}

	:where(.admin) :global(.error) {
		color: var(--color-accent);
	}
</style>
