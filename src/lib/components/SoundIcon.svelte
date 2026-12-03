<!--
  The speaker icon on video sound buttons (home video, project videos):
  crossed out when muted, with sound waves when not, a play triangle while
  the video is paused. Drawn in the text colour.
-->

<script>
	let { muted, paused = false } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">
	{#if paused}
		<path d="M8 5v14l11-7z" fill="currentColor" />
	{:else}
		<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
		{#if muted}
			<path d="M16 9l6 6m0-6l-6 6" />
		{:else}
			<path d="M16 9a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11" />
		{/if}
	{/if}
</svg>

<style>
	svg {
		width: 24px;
		height: 24px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
