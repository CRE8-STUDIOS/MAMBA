<!--
  "Words on this page" in an admin editor: every fixed word of one page
  (#lib/texts.js), grouped under small headings, with its own Save button.
  Each field shows the built-in word in grey; leave it empty to keep it.
  Posts to the editor's ?/texts action (saveTexts in #lib/server/admin.js).
-->

<script>
	import { enhance } from '$app/forms';
	import { TEXTS } from '#lib/texts.js';

	// page: 'home', 'digitals', 'portfolio' or 'work'. saved: { key: word }
	let { page, saved = {} } = $props();

	// [['Menu', [[key, text], …]], …] in the order of texts.js
	const groups = $derived(
		Object.entries(
			Object.entries(TEXTS)
				.filter(([, text]) => text.page === page)
				.reduce((all, [key, text]) => {
					(all[text.group] ??= []).push([key, text]);
					return all;
				}, {})
		)
	);
</script>

<form
	method="POST"
	action="?/texts"
	class="texts"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
>
	<h2>Words on this page</h2>
	<p class="hint">
		The grey word is what the site shows now. Type to change it; empty = back to it.
	</p>

	{#each groups as [group, texts] (group)}
		<fieldset>
			<legend>{group}</legend>
			<div class="grid">
				{#each texts as [key, text] (key)}
					<label>
						{text.label}
						<input name={key} value={saved[key] ?? ''} placeholder={text.value} />
					</label>
				{/each}
			</div>
		</fieldset>
	{/each}

	<button class="button" type="submit">Save words</button>
</form>

<style>
	.texts {
		display: grid;
		gap: var(--space-md);
		max-width: 60rem;
		margin-top: var(--space-2xl);
	}

	h2 {
		font-family: var(--font-body);
		font-size: 1rem;
		letter-spacing: var(--tracking-body);
	}

	.hint {
		margin-top: calc(var(--space-sm) * -1);
		font-size: 0.875rem;
	}

	fieldset {
		display: grid;
		gap: var(--space-sm);
		padding: var(--space-md);
		border: 1px solid var(--color-grey-dark);
		border-radius: 4px;
	}

	legend {
		padding-inline: var(--space-xs);
		font-size: 0.875rem;
		text-transform: uppercase;
		letter-spacing: var(--tracking-body);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: var(--space-md);
	}
</style>
