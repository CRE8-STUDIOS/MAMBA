<!--
  Admins page (/admin/admins): the list of people who may use the admin, a
  form to invite someone new and a Remove button per person (not for
  yourself). Plain forms, so it all works without JavaScript too.
-->

<script>
	import { enhance } from '$app/forms';

	let { data, form } = $props();
</script>

<svelte:head>
	<title>Admins · MAMBA admin</title>
</svelte:head>

<h1 class="font-display">Admins</h1>
<p class="intro">
	People on this list can use the admin. To invite someone, add their email: they then click
	<strong>Create account</strong> on the sign-in page.
</p>

<!-- The answer of the last action: "added", "removed" or an error -->
{#if form?.message}<p class="message" role="status">{form.message}</p>{/if}
{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

<ul class="list">
	{#each data.admins as email (email)}
		<li>
			<span>{email}</span>
			{#if email === data.email}
				<span class="you">You</span>
			{:else}
				<!-- A confirm question first, because removing takes their access away -->
				<form
					method="POST"
					action="?/remove"
					use:enhance={({ cancel }) => {
						if (!confirm(`Remove ${email} as admin?`)) cancel();
					}}
				>
					<input type="hidden" name="email" value={email} />
					<button class="button quiet" type="submit">Remove</button>
				</form>
			{/if}
		</li>
	{/each}
</ul>

<form class="add" method="POST" action="?/add" use:enhance>
	<label>
		Invite by email
		<input name="email" type="email" required placeholder="name@example.com" />
	</label>
	<button class="button" type="submit">Add admin</button>
</form>

<style>
	h1 {
		margin-bottom: var(--space-sm);
		font-size: var(--text-lg);
	}

	.intro {
		max-width: 40rem;
		margin-bottom: var(--space-md);
	}

	.message {
		margin-bottom: var(--space-md);
	}

	.list {
		display: grid;
		max-width: 40rem;
		margin-bottom: var(--space-lg);
		border-top: 1px solid var(--color-grey-dark);
	}

	.list li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-sm);
		min-height: 3.5rem;
		border-bottom: 1px solid var(--color-grey-dark);
	}

	.you {
		font-size: 0.875rem;
		text-transform: uppercase;
	}

	.add {
		display: grid;
		gap: var(--space-sm);
		max-width: 24rem;
	}
</style>
