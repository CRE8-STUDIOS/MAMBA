<!--
  Adding several photos/videos at once (digitals, a project's gallery, the
  magazine pages). Used inside a form that posts to an "add" action.
  With JavaScript: choosing files uploads them straight to storage, then the
  form is sent with their links (name="uploaded") and the list updates.
  Without JavaScript: the files go with the form (name="files") and the server
  uploads them; the form needs enctype="multipart/form-data".
  The server reads both with uploadedFiles(form) in #lib/server/admin.js.
-->

<script>
	import { onMount } from 'svelte';
	import { uploadFile } from '#lib/adminUpload.js';

	let { label, folder, bucket = 'media', accept = 'image/*' } = $props();

	let links = $state([]);
	let status = $state('');
	let error = $state('');
	let js = $state(false);
	let input = $state();
	onMount(() => (js = true));

	async function choose(event) {
		const files = [...(event.currentTarget.files ?? [])];
		if (!files.length) return;
		const form = event.currentTarget.form;
		error = '';
		links = [];

		// One by one, so the counter shows progress
		for (const [index, file] of files.entries()) {
			status = `Uploading ${index + 1} of ${files.length}…`;
			try {
				links.push((await uploadFile(file, { folder, bucket })).url);
			} catch (e) {
				error = e.message;
			}
		}
		status = '';
		input.value = '';
		// Wait for the hidden inputs to be on the page, then send the form
		if (links.length) setTimeout(() => form.requestSubmit(), 0);
	}
</script>

<div class="multi">
	<label class="button">
		{status || label}
		<input
			bind:this={input}
			class="visually-hidden"
			type="file"
			multiple
			{accept}
			name={js ? undefined : 'files'}
			onchange={js ? choose : undefined}
			disabled={!!status}
		/>
	</label>

	{#each links as link (link)}
		<input type="hidden" name="uploaded" value={link} />
	{/each}

	<!-- Without JavaScript choosing files doesn't send anything by itself -->
	{#if !js}<button class="button quiet" type="submit">Upload</button>{/if}

	<span role="status">{status}</span>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
</div>

<style>
	.multi {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-sm);
	}

	.button {
		display: inline-block;
		cursor: pointer;
	}

	.button:focus-within {
		outline: 2px solid var(--color-accent);
		outline-offset: 3px;
	}
</style>
