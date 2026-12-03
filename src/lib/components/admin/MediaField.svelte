<!--
  One photo or video field in an admin form: a preview of what's there now,
  a button to choose a new file and a Remove tick box.
  With JavaScript the new file is uploaded straight away (see
  #lib/adminUpload.js) and the field only sends its link when the form is
  saved. Without JavaScript the file itself goes with the form and the server
  uploads it (the form needs enctype="multipart/form-data" for that).
  The server reads it with fileValue(form, name) in #lib/server/admin.js.
-->

<script>
	import { onMount } from 'svelte';
	import { uploadFile } from '#lib/adminUpload.js';

	// accept: 'image/*', 'video/*' or both. hint: a line under the label.
	let { label, name, value = '', folder, accept = 'image/*', bucket = 'media', hint } = $props();

	// A file chosen here (not saved yet) wins over the saved value
	let picked = $state(null);
	const current = $derived(picked ?? value ?? '');
	let busy = $state(false);
	let error = $state('');
	let js = $state(false);
	onMount(() => (js = true));

	// After saving, the server's new value is shown again
	$effect(() => {
		value;
		picked = null;
	});

	const video = $derived(/\.(mp4|webm|mov|m4v)(\?|$)/i.test(current));

	async function choose(event) {
		// Keep the input: the event is gone once the upload has finished
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		busy = true;
		error = '';
		try {
			picked = (await uploadFile(file, { folder, bucket })).url;
		} catch (e) {
			error = e.message;
		}
		busy = false;
		input.value = '';
	}
</script>

<fieldset class="media">
	<legend>{label}</legend>
	{#if hint}<p class="hint">{hint}</p>{/if}

	<div class="preview">
		{#if current && video}
			<video src={current} muted controls preload="metadata"></video>
		{:else if current}
			<img src={current} alt="" />
		{:else}
			<span>Empty</span>
		{/if}
	</div>

	<input type="hidden" {name} value={current} />

	<div class="controls">
		<!-- With JavaScript the file is uploaded here; without, it goes with the form -->
		<label class="button quiet">
			{busy ? 'Uploading…' : current ? 'Replace' : 'Choose file'}
			<input
				class="visually-hidden"
				type="file"
				{accept}
				name={js ? undefined : `${name}-file`}
				onchange={js ? choose : undefined}
				disabled={busy}
			/>
		</label>
		{#if value}
			<label class="remove">
				<input type="checkbox" name="remove-{name}" />
				Remove
			</label>
		{/if}
	</div>

	{#if error}<p class="error" role="alert">{error}</p>{/if}
	{#if current !== (value ?? '') && !busy}
		<p class="hint">New file ready: click Save to keep it.</p>
	{/if}
</fieldset>

<style>
	.media {
		display: grid;
		gap: var(--space-xs);
		min-width: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: var(--space-xs);
		font-size: 0.875rem;
		text-transform: uppercase;
		letter-spacing: var(--tracking-body);
	}

	.preview {
		display: grid;
		place-items: center;
		width: 100%;
		max-width: 16rem;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: 4px;
		background-color: var(--color-surface);
		font-size: 0.875rem;
	}

	.preview img,
	.preview video {
		width: 100%;
		height: 100%;
		object-fit: contain;
		background-color: var(--color-black);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-sm);
	}

	/* The file button: the real input is hidden inside the label, which acts
	   as the button and stays reachable by keyboard through the input */
	.controls .button {
		display: inline-block;
		cursor: pointer;
	}

	.controls .button:focus-within {
		outline: 2px solid var(--color-accent);
		outline-offset: 3px;
	}

	.remove {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}

	.hint {
		font-size: 0.875rem;
	}
</style>
