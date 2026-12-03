<!--
  One photo or video field in an admin form, as a tile: empty it says
  "+ Add photo" and the whole tile is the button; filled it shows the photo
  or video, and clicking it replaces it. Remove is a small button under it.
  With JavaScript the new file is uploaded straight away (see
  #lib/adminUpload.js) and the field only sends its link when the form is
  saved. Without JavaScript the file itself goes with the form and the server
  uploads it (the form needs enctype="multipart/form-data" for that), and
  Remove is a tick box.
  The server reads it with fileValue(form, name) in #lib/server/admin.js.
-->

<script>
	import { onMount } from 'svelte';
	import { uploadFile } from '#lib/adminUpload.js';
	import { isVideo } from '#lib/video.js';

	// accept: 'image/*', 'video/*' or both. hint: a line under the tile.
	// shape: the tile's shape, e.g. '4 / 3', '3 / 4' or '16 / 9'
	// maxMB: largest file allowed (default 50 MB, see #lib/adminUpload.js)
	let {
		label,
		name,
		value = '',
		folder,
		accept = 'image/*',
		bucket = 'media',
		hint,
		shape = '4 / 3',
		maxMB = undefined
	} = $props();

	// A file chosen here (not saved yet) wins over the saved value
	let picked = $state(null);
	let removing = $state(false);
	const current = $derived(removing ? '' : (picked ?? value ?? ''));
	let busy = $state(false);
	let error = $state('');
	let js = $state(false);
	onMount(() => (js = true));

	// After saving, the server's new value is shown again
	$effect(() => {
		value;
		picked = null;
		removing = false;
	});

	const video = $derived(isVideo(current));
	const what = $derived(
		accept.startsWith('video') ? 'video' : accept.includes('video') ? 'photo or video' : 'photo'
	);
	const changed = $derived(current !== (value ?? ''));

	async function choose(event) {
		// Keep the input: the event is gone once the upload has finished
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		busy = true;
		error = '';
		try {
			picked = (await uploadFile(file, { folder, bucket, maxMB })).url;
			removing = false;
		} catch (e) {
			error = e.message;
		}
		busy = false;
		input.value = '';
	}
</script>

<div class="media">
	<span class="label" id="{name}-label">{label}</span>

	<!-- The tile is a label: clicking anywhere on it opens the file picker -->
	<label class="tile" class:empty={!current} style:aspect-ratio={shape}>
		{#if busy}
			<span class="state">Uploading…</span>
		{:else if current && video}
			<video src={current} muted preload="metadata"></video>
		{:else if current}
			<img src={current} alt="" />
		{:else}
			<span class="state"><span class="plus" aria-hidden="true">+</span> Add {what}</span>
		{/if}

		<input
			class="visually-hidden"
			type="file"
			{accept}
			aria-labelledby="{name}-label"
			name={js ? undefined : `${name}-file`}
			onchange={js ? choose : undefined}
			disabled={busy}
		/>
	</label>

	<input type="hidden" {name} value={current} />
	{#if removing}<input type="hidden" name="remove-{name}" value="on" />{/if}

	{#if current && js}
		<div class="actions">
			<span class="hint">Click to replace</span>
			<button class="small" type="button" onclick={() => (removing = true)}>Remove</button>
		</div>
	{:else if value && !js}
		<label class="check"><input type="checkbox" name="remove-{name}" /> Remove</label>
	{/if}

	{#if hint}<p class="hint">{hint}</p>{/if}
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	{#if changed && !busy}<p class="unsaved">Not saved yet: click Save.</p>{/if}
</div>

<style>
	.media {
		display: grid;
		align-content: start;
		gap: 0.5rem;
		min-width: 0;
	}

	.label {
		font-size: 0.9rem;
		font-weight: 500;
	}

	.tile {
		position: relative;
		display: grid;
		place-items: center;
		overflow: hidden;
		border-radius: 12px;
		background-color: var(--admin-soft);
		cursor: pointer;
		transition: box-shadow 0.15s;
	}

	.tile:hover,
	.tile:focus-within {
		box-shadow: 0 0 0 3px rgb(0 0 0 / 0.12);
	}

	.tile.empty {
		border: 2px dashed var(--admin-line);
	}

	.tile img,
	.tile video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.state {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.95rem;
		color: var(--admin-muted);
	}

	.plus {
		display: grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		background-color: var(--admin-card);
		font-size: 1.1rem;
		color: var(--admin-text);
	}

	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.small {
		padding: 0.25rem 0.75rem;
		border: 1px solid var(--admin-line);
		border-radius: 999px;
		background-color: var(--admin-card);
		font-size: 0.85rem;
		color: var(--color-accent);
	}

	.check {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.unsaved {
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--color-accent);
	}
</style>
