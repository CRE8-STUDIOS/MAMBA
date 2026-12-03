<!--
  Admin login page (/admin/login). A plain form that posts to the server, so
  it also works without JavaScript; with JavaScript (enhance) it doesn't
  reload the page.
-->

<script>
	import { enhance } from '$app/forms';
	import AdminShell from '#lib/components/admin/AdminShell.svelte';

	let { data, form } = $props();
	let busy = $state(false);
</script>

<svelte:head>
	<title>Admin login · MAMBA</title>
</svelte:head>

<AdminShell>
	<section class="narrow card">
		<h1 class="font-display">MAMBA</h1>
		<p class="lead">Admin</p>

		<form
			method="POST"
			action="?/login"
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
			<label>
				Password
				<input name="password" type="password" autocomplete="current-password" required />
			</label>

			<!-- role="alert" so screen readers announce it straight away -->
			{#if form?.error}
				<p class="error" role="alert">{form.error}</p>
			{:else if data.denied}
				<p class="error" role="alert">This account has no access to the admin.</p>
			{/if}

			<button class="button" type="submit" disabled={busy}>
				{busy ? 'Signing in…' : 'Sign in'}
			</button>
		</form>

		<div class="links">
			<a href="/admin/forgot">Forgot password?</a>
			<a href="/admin/signup">Create account</a>
		</div>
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
		font-size: var(--text-xl);
	}

	.lead {
		margin-top: calc(var(--space-md) * -1);
		text-transform: uppercase;
	}

	form {
		display: grid;
		gap: var(--space-md);
	}

	/* Forgot password / Create account, small under the form */
	.links {
		display: flex;
		gap: var(--space-md);
		font-size: 0.875rem;
	}

	.links a {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
