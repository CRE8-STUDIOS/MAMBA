<!--
  Create account page (/admin/signup), for invited admins. Email and a
  password twice; then a confirmation email, or straight into the admin when
  Supabase doesn't ask for confirmation. Works without JavaScript too.
-->

<script>
	import { enhance } from '$app/forms';
	import AdminShell from '#lib/components/admin/AdminShell.svelte';

	let { form } = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>Create account · MAMBA admin</title>
</svelte:head>

<AdminShell>
	<section class="narrow card">
		<h1 class="font-display">Create account</h1>

		{#if form?.sent}
			<p role="status">
				Almost there: open the link we've sent to your email to confirm your account. No email?
				Check your spam folder.
			</p>
			<a href="/admin/login">Back to sign in</a>
		{:else}
			<p>For people an admin has invited. Use the email you were invited with.</p>

			<form
				method="POST"
				use:enhance={() => {
					busy = true;
					return async ({ update }) => {
						await update({ reset: false });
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
				<label>
					Password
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
					{busy ? 'Creating…' : 'Create account'}
				</button>
			</form>

			<a href="/admin/login">I already have an account</a>
		{/if}
	</section>
</AdminShell>

<style>
	.narrow {
		display: grid;
		gap: var(--space-md);
		width: min(calc(100% - 2rem), 26rem);
		margin: 12svh auto 2rem;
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
