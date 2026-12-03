<!--
  Up, down and delete buttons for one item in an admin list. Each is a small
  form posting to the page's ?/move and ?/delete actions with the item's id,
  so it works without JavaScript too. Delete asks first (with JavaScript).
-->

<script>
	import { enhance } from '$app/forms';

	// what: how the item is named in the delete question, e.g. "this photo"
	let { id, first = false, last = false, what = 'this item' } = $props();
</script>

<div class="actions">
	<form method="POST" action="?/move" use:enhance>
		<input type="hidden" name="id" value={id} />
		<button class="icon" name="dir" value="up" disabled={first} aria-label="Move up">↑</button>
		<button class="icon" name="dir" value="down" disabled={last} aria-label="Move down">↓</button>
	</form>
	<form
		method="POST"
		action="?/delete"
		use:enhance={({ cancel }) => {
			if (!confirm(`Delete ${what}? This can't be undone.`)) cancel();
		}}
	>
		<input type="hidden" name="id" value={id} />
		<button class="icon delete" aria-label="Delete {what}">✕</button>
	</form>
</div>

<style>
	.actions {
		display: flex;
		gap: var(--space-xs);
	}

	form {
		display: flex;
		gap: var(--space-xs);
	}

	.icon {
		width: 2.25rem;
		height: 2.25rem;
		border: 1px solid var(--color-black);
		border-radius: 50%;
		background-color: var(--color-white);
		line-height: 1;
	}

	.icon:disabled {
		opacity: 0.3;
		cursor: default;
	}

	.delete {
		color: var(--color-accent);
		border-color: var(--color-accent);
	}
</style>
