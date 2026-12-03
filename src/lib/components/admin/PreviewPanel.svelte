<!--
  Live preview of a page next to an admin form. A "Preview" button opens a
  panel on the right with the page in it, as on a computer or on a phone
  (scaled down to fit). After each save (`version` changes) it reloads and
  scrolls back to where you were, so you see your change straight away.
  Without JavaScript the button is a plain link that opens the page in a new tab.
-->

<script>
	// src: the page to show. version: anything that changes after a save.
	let { src, version } = $props();

	let open = $state(false);
	let device = $state('desktop');
	let frame = $state();
	let boxWidth = $state(0);
	let boxHeight = $state(0);

	// The page is drawn at a real screen width and scaled down to the panel
	const pageWidth = $derived(device === 'desktop' ? 1440 : 390);
	const scale = $derived(boxWidth ? Math.min(1, boxWidth / pageWidth) : 1);

	// Reload after a save, keeping the scroll position. The first run only
	// remembers the version, so opening the panel doesn't reload twice.
	let scrollY = 0;
	let seen;
	$effect(() => {
		const current = version;
		if (seen !== undefined && current !== seen && frame?.contentWindow) {
			scrollY = frame.contentWindow.scrollY;
			frame.contentWindow.location.reload();
		}
		seen = current;
	});

	function restoreScroll() {
		frame?.contentWindow?.scrollTo(0, scrollY);
	}

	function toggle(event) {
		event.preventDefault();
		open = !open;
	}
</script>

<a class="button quiet toggle" href={src} target="_blank" rel="noopener" onclick={toggle}>
	{open ? 'Hide preview' : 'Preview'}
</a>

{#if open}
	<aside class="preview" aria-label="Preview">
		<div class="bar">
			<div class="devices" role="group" aria-label="Show as">
				<button
					type="button"
					aria-pressed={device === 'desktop'}
					onclick={() => (device = 'desktop')}
				>
					Computer
				</button>
				<button type="button" aria-pressed={device === 'phone'} onclick={() => (device = 'phone')}>
					Phone
				</button>
			</div>
			<a class="link hint" href={src} target="_blank" rel="noopener">Open ↗</a>
			<button type="button" class="close" aria-label="Close preview" onclick={() => (open = false)}>
				×
			</button>
		</div>

		<div class="box" bind:clientWidth={boxWidth} bind:clientHeight={boxHeight}>
			<iframe
				bind:this={frame}
				title="Preview of the page"
				{src}
				onload={restoreScroll}
				style:width="{pageWidth}px"
				style:height="{boxHeight / scale}px"
				style:transform="scale({scale})"
				style:left={device === 'phone' ? `calc(50% - ${(pageWidth * scale) / 2}px)` : '0'}
			></iframe>
		</div>
	</aside>
{/if}

<style>
	.toggle {
		width: fit-content;
	}

	/* Fixed on the right, the full height of the screen. The admin layout
	   makes room for it (see :global below), so the form stays usable. */
	.preview {
		--preview-width: min(46vw, 52rem);
		position: fixed;
		inset: 0 0 0 auto;
		z-index: 20;
		display: grid;
		grid-template-rows: auto 1fr;
		width: var(--preview-width);
		border-left: 1px solid var(--admin-line);
		background-color: var(--admin-soft);
	}

	:global(.layout:has(.preview)) {
		padding-right: min(46vw, 52rem);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--admin-line);
		background-color: var(--admin-card);
	}

	.devices {
		display: flex;
		padding: 0.2rem;
		border-radius: 999px;
		background-color: var(--admin-soft);
	}

	.devices button {
		padding: 0.35rem 0.9rem;
		border: 0;
		border-radius: 999px;
		background: none;
		font: inherit;
		font-size: 0.9rem;
		color: var(--admin-muted);
		cursor: pointer;
	}

	.devices button[aria-pressed='true'] {
		background-color: var(--admin-card);
		color: var(--admin-text);
		box-shadow: var(--admin-shadow);
	}

	.close {
		margin-left: auto;
		width: 2.25rem;
		height: 2.25rem;
		border: 0;
		border-radius: 50%;
		background: none;
		font-size: 1.5rem;
		line-height: 1;
		color: var(--admin-text);
		cursor: pointer;
	}

	.close:hover {
		background-color: var(--admin-soft);
	}

	.box {
		position: relative;
		overflow: hidden;
	}

	iframe {
		position: absolute;
		top: 0;
		border: 0;
		background-color: var(--color-white);
		transform-origin: 0 0;
	}

	/* Smaller screens: no room next to the form, so the preview goes over
	   it, full screen, until you close it */
	@media (max-width: 1100px) {
		.preview {
			--preview-width: 100vw;
		}

		:global(.layout:has(.preview)) {
			padding-right: 0;
		}
	}
</style>
