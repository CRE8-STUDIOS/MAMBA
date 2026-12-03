<!--
  Admin → Texts (/admin/texts): every fixed word on the site, grouped by
  where it shows. Each field shows the built-in word in grey; leave it empty
  to keep that word.
-->

<script>
	import { enhance } from '$app/forms';
	import Notice from '#lib/components/admin/Notice.svelte';
	import { TEXTS } from '#lib/texts.js';

	let { data, form } = $props();

	// { 'Menu': [[key, text], …], 'Header': […], … } in the order of texts.js
	const groups = Object.entries(TEXTS).reduce((all, [key, text]) => {
		(all[text.group] ??= []).push([key, text]);
		return all;
	}, {});
</script>

<svelte:head>
	<title>Texts · MAMBA admin</title>
</svelte:head>

<h1 class="font-display">Texts</h1>
<p class="intro">
	Every fixed word on the site. The grey word is what the site shows now; type to change it, empty a
	field to go back to it.
</p>
<Notice {form} />

<form
	method="POST"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
>
	{#each Object.entries(groups) as [group, texts] (group)}
		<fieldset>
			<legend>{group}</legend>
			<div class="grid">
				{#each texts as [key, text] (key)}
					<label>
						{text.label}
						<input name={key} value={data.saved[key] ?? ''} placeholder={text.value} />
					</label>
				{/each}
			</div>
		</fieldset>
	{/each}

	<!-- Stays at the bottom of the screen, so you don't scroll to save -->
	<div class="save">
		<button class="button" type="submit">Save all texts</button>
	</div>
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

	form {
		display: grid;
		gap: var(--space-lg);
		max-width: 70rem;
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
		font-size: 1rem;
		text-transform: uppercase;
		letter-spacing: var(--tracking-body);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--space-md);
	}

	.save {
		position: sticky;
		bottom: 0;
		padding-block: var(--space-sm);
		background-color: var(--color-bg);
	}
</style>
