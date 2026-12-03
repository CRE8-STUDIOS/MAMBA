<!--
  The answer of the last save in the admin, as a small message at the bottom
  of the screen: "Saved ✓" (fades away by itself) or what went wrong (stays
  until the next save). `form` is the page's form prop (the action's result).
  role="status" and role="alert" make screen readers read it out.
-->

<script>
	let { form } = $props();
</script>

{#if form?.error}
	<p class="toast error" role="alert">{form.error}</p>
{:else if form?.message}
	<!-- {#key}: a new save shows (and fades) the message again -->
	{#key form}
		<p class="toast" role="status">{form.message}</p>
	{/key}
{/if}

<style>
	.toast {
		position: fixed;
		left: 50%;
		bottom: 1.5rem;
		z-index: 20;
		max-width: calc(100vw - 2rem);
		padding: 0.7rem 1.2rem;
		border-radius: 999px;
		background-color: var(--admin-text);
		color: var(--color-white);
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.2);
		translate: -50% 0;
		animation: toast 3.5s ease forwards;
	}

	.toast.error {
		border-radius: 14px;
		background-color: var(--color-accent);
		animation: appear 0.2s ease;
	}

	/* Slides up, stays a moment, fades away */
	@keyframes toast {
		0% {
			opacity: 0;
			translate: -50% 1rem;
		}
		8%,
		80% {
			opacity: 1;
			translate: -50% 0;
		}
		100% {
			opacity: 0;
			visibility: hidden;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
			translate: -50% 1rem;
		}
	}

	/* Reduced motion: no sliding, and the message just stays */
	@media (prefers-reduced-motion: reduce) {
		.toast,
		.toast.error {
			animation: none;
		}
	}
</style>
