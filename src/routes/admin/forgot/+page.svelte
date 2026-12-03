<!--
  "Forgot password" page (/admin/forgot): ask for the email, Supabase sends a
  link to choose a new password. A plain form, so it works without JavaScript.
-->

<script>
	import { enhance } from '$app/forms';
	import AdminShell from '#lib/components/admin/AdminShell.svelte';

	let { form } = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>Forgot password · MAMBA admin</title>
</svelte:head>

<AdminShell>
	<section class="narrow card">
		<h1 class="font-display">Forgot password</h1>

		{#if form?.sent}
			<!-- role="status": screen readers read it out when it appears -->
			<p role="status">
				If this email has an admin account, a link to choose a new password is on its way. Open it
				in this same browser. No email? Check your spam folder.
			</p>
			<a href="/admin/login">Back to sign in</a>
		{:else}
			<p>Fill in your email and you'll get a link to choose a new password.</p>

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
					Email
					<input
						name="email"
						type="email"
						autocomplete="username"
						required
						value={form?.email ?? ''}
					/>
				</label>

				{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

				<button class="button" type="submit" disabled={busy}>
					{busy ? 'Sending…' : 'Send link'}
				</button>
			</form>

			<a href="/admin/login">Back to sign in</a>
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

	a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
