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
		<button name="dir" value="up" disabled={first} aria-label="Move up" title="Move up">↑</button>
		<button name="dir" value="down" disabled={last} aria-label="Move down" title="Move down">
			↓
		</button>
	</form>
	<form
		method="POST"
		action="?/delete"
		use:enhance={({ cancel }) => {
			if (!confirm(`Delete ${what}? This can't be undone.`)) cancel();
		}}
	>
		<input type="hidden" name="id" value={id} />
		<button class="delete" aria-label="Delete {what}" title="Delete">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" />
			</svg>
		</button>
	</form>
</div>

<style>
	.actions {
		display: flex;
		gap: 0.25rem;
	}

	form {
		display: flex;
		gap: 0.25rem;
	}

	button {
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 10px;
		color: var(--admin-muted);
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	button:hover:not(:disabled) {
		background-color: var(--admin-soft);
		color: var(--admin-text);
	}

	button:disabled {
		opacity: 0.25;
		cursor: default;
	}

	.delete:hover {
		color: var(--color-accent);
	}

	svg {
		width: 1.1rem;
		height: 1.1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
