<!--
  Adding several photos/videos at once (digitals, a project's gallery, the
  magazine pages): a wide dashed area you click, or drop files on. Used
  inside a form that posts to an "add" action.
  With JavaScript: the files are uploaded straight to storage, then the form
  is sent with their links (name="uploaded") and the list updates.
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
	let dragging = $state(false);
	let input = $state();
	onMount(() => (js = true));

	// Uploads the files one by one (so the counter shows progress), then
	// sends the form with their links
	async function upload(fileList, form) {
		const files = [...fileList].filter((file) =>
			accept.split(',').some((type) => file.type.startsWith(type.replace('*', '')))
		);
		if (!files.length) return;
		error = '';
		links = [];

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

	function drop(event) {
		event.preventDefault();
		dragging = false;
		if (!status) upload(event.dataTransfer.files, input.form);
	}
</script>

<div class="multi">
	<label
		class="area"
		class:dragging
		ondragover={js ? (event) => (event.preventDefault(), (dragging = true)) : undefined}
		ondragleave={js ? () => (dragging = false) : undefined}
		ondrop={js ? drop : undefined}
	>
		<span class="plus" aria-hidden="true">+</span>
		<span>
			<strong>{status || label}</strong>
			{#if !status}<span class="hint">
					Click to choose, or drop files here. Several at once is fine.
				</span>{/if}
		</span>
		<input
			bind:this={input}
			class="visually-hidden"
			type="file"
			multiple
			{accept}
			name={js ? undefined : 'files'}
			onchange={js
				? (event) => upload(event.currentTarget.files, event.currentTarget.form)
				: undefined}
			disabled={!!status}
		/>
	</label>

	{#each links as link (link)}
		<input type="hidden" name="uploaded" value={link} />
	{/each}

	<!-- Without JavaScript choosing files doesn't send anything by itself -->
	{#if !js}<button class="button" type="submit">Upload</button>{/if}

	{#if error}<p class="error" role="alert">{error}</p>{/if}
</div>

<style>
	.multi {
		display: grid;
		gap: 0.75rem;
	}

	.area {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem;
		border: 2px dashed var(--admin-line);
		border-radius: 12px;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}

	.area:hover,
	.area:focus-within,
	.area.dragging {
		border-color: var(--admin-text);
		background-color: var(--admin-soft);
	}

	.area > span:last-of-type {
		display: grid;
		gap: 0.1rem;
	}

	.plus {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		background-color: var(--admin-text);
		color: var(--color-white);
		font-size: 1.4rem;
	}

	strong {
		font-weight: 600;
	}
</style>
