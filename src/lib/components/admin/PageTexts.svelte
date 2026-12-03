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
	class="card"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
>
	<h2>Words on this page</h2>
	<p class="lead">
		The grey word is what the site shows now. Type to change it, or leave it empty to keep it.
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
	fieldset {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		border: 0;
	}

	/* Small grey heading above each group of words */
	legend {
		margin-bottom: 0.75rem;
		font-size: 0.8rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--admin-muted);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 1rem;
	}
</style>
