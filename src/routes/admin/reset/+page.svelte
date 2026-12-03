<!--
  New password page (/admin/reset), opened from the "forgot password" email.
  Asks for the new password twice. If the link expired, it says so and links
  to asking for a new one.
-->

<script>
	import { enhance } from '$app/forms';
	import AdminShell from '#lib/components/admin/AdminShell.svelte';

	let { data, form } = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>New password · MAMBA admin</title>
</svelte:head>

<AdminShell>
	<section class="narrow card">
		<h1 class="font-display">New password</h1>

		{#if data.ready}
			<form
				method="POST"
				use:enhance={() => {
					busy = true;
					return async ({ update }) => {
						await update();
						busy = false;
					};
				}}
			>
				<label>
					New password
					<input
						name="password"
						type="password"
						autocomplete="new-password"
						minlength="10"
						required
						aria-describedby="password-hint"
					/>
				</label>
				<p id="password-hint" class="hint">At least 10 characters.</p>

				<label>
					Same password again
					<input name="repeat" type="password" autocomplete="new-password" required />
				</label>

				{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

				<button class="button" type="submit" disabled={busy}>
					{busy ? 'Saving…' : 'Save and sign in'}
				</button>
			</form>
		{:else}
			<p role="alert">
				This link has expired or was already used. Links only work once, and only in the browser
				where you asked for them.
			</p>
			<a href="/admin/forgot">Ask for a new link</a>
		{/if}
	</section>
</AdminShell>

<style>
	.narrow {
		display: grid;
		gap: var(--space-md);
		width: min(calc(100% - 2rem), 26rem);
		margin: 15svh auto 2rem;
	}

	h1 {
		font-size: var(--text-lg);
	}

	form {
		display: grid;
		gap: var(--space-md);
	}

	.hint {
		margin-top: calc(var(--space-sm) * -1);
		font-size: 0.875rem;
	}

	a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
