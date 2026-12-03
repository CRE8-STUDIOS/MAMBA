<!--
  The answer of the last save in the admin: "Saved ✓" or what went wrong.
  `form` is the page's form prop (the action's result). role="status" and
  role="alert" make screen readers read it out.
-->

<script>
	let { form } = $props();
</script>

{#if form?.error}
	<p class="notice error" role="alert">{form.error}</p>
{:else if form?.message}
	<p class="notice" role="status">{form.message}</p>
{/if}

<style>
	/* Stays in view at the top while scrolling a long page */
	.notice {
		position: sticky;
		top: var(--space-sm);
		z-index: 5;
		width: fit-content;
		margin-bottom: var(--space-md);
		padding: var(--space-xs) var(--space-sm);
		border-radius: 4px;
		background-color: var(--color-black);
		color: var(--color-white);
	}

	.notice.error {
		background-color: var(--color-accent);
		color: var(--color-white);
	}
</style>
