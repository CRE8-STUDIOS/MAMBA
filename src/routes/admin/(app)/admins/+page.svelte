<!--
  Admins page (/admin/admins): the people who may use the admin, a form to
  invite someone new and a Remove button per person (not for yourself).
  Plain forms, so it all works without JavaScript too.
-->

<script>
	import { enhance } from '$app/forms';
	import Notice from '#lib/components/admin/Notice.svelte';

	let { data, form } = $props();
</script>

<svelte:head>
	<title>Admins · MAMBA admin</title>
</svelte:head>

<header>
	<h1>Admins</h1>
	<p class="lead">People on this list can use this admin.</p>
</header>

<Notice {form} />

<section class="card">
	<h2>Who has access</h2>
	<ul class="people">
		{#each data.admins as email (email)}
			<li>
				<span class="avatar" aria-hidden="true">{email[0].toUpperCase()}</span>
				<span class="email">{email}</span>
				{#if email === data.email}
					<span class="you">You</span>
				{:else}
					<!-- A question first, because removing takes their access away -->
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
</section>

<form class="card" method="POST" action="?/add" use:enhance>
	<h2>Invite someone</h2>
	<p class="lead">
		Add their email. They then click <strong>Create account</strong> on the sign-in page and choose a
		password.
	</p>
	<div class="invite">
		<label>
			<span class="visually-hidden">Email</span>
			<input name="email" type="email" required placeholder="name@example.com" />
		</label>
		<button class="button" type="submit">Invite</button>
	</div>
</form>

<style>
	.people {
		display: grid;
	}

	.people li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding-block: 0.75rem;
		border-bottom: 1px solid var(--admin-line);
	}

	.people li:first-child {
		border-top: 1px solid var(--admin-line);
	}

	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 50%;
		background-color: var(--admin-soft);
		font-weight: 600;
	}

	.email {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.you {
		padding: 0.2rem 0.7rem;
		border-radius: 999px;
		background-color: var(--admin-soft);
		font-size: 0.85rem;
		color: var(--admin-muted);
	}

	.invite {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.invite label {
		flex: 1 1 16rem;
	}
</style>
