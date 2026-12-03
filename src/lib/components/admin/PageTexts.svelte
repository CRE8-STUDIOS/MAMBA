<!--
  The "Text" card in an admin editor: every fixed bit of text of one page
  (#lib/texts.js), grouped under small headings, with its own Save button.
  Each field shows the original text in grey; leave it empty to keep it.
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
	<h2>Text</h2>
	<p class="lead">
		Change any text on this page. Leave a field empty to keep the text shown in grey.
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

	<button class="button" type="submit">Save text</button>
</form>

<style>
	fieldset {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		border: 0;
	}

	/* Small heading above each group of texts */
	legend {
		margin-bottom: 0.75rem;
		font-size: 0.95rem;
		font-weight: 600;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 1rem;
	}
</style>
