<!--
  One page of the Portfolio magazine: a full photo and a small brand credit in
  a corner. The cover (position 1) also gets the masthead, the issue and season
  labels and a small barcode. Sizes are in page pixels: the page is drawn
  520px wide and the magazine scales it to the screen.
  Without a page (the empty filler page) it is a plain sheet of paper.
-->

<script>
	let { page = null, issue = null, height = 700 } = $props();

	const isCover = $derived(page?.position === 1);

	// A photo that is really slow is hidden and fades in once it is there, so a
	// slow connection shows a calm dark page instead of a photo drawing in line
	// by line. Anything ready within a moment (nearly always, since the
	// magazine loads its photos ahead) shows straight away, so turns never flash.
	let img = $state();
	let pending = $state(false);
	$effect(() => {
		if (!img || img.complete) return;
		const timer = setTimeout(() => {
			if (!img.complete) pending = true;
		}, 150);
		return () => clearTimeout(timer);
	});

	// Credits sit on the outer edge: right on right hand (odd) pages, left on
	// even pages. The cover keeps it left because the barcode is on the right.
	const creditRight = $derived(page && page.position > 1 && page.position % 2 === 1);

	// Barcode text, e.g. "0 26 MAMBA 01": year from the season, number from the issue label
	const barcodeText = $derived.by(() => {
		const year = issue?.season_label?.match(/\d{2}(\d{2})\b/)?.[1] ?? '';
		const number = issue?.issue_label?.match(/\d+/)?.[0] ?? '';
		return ['0', year, issue?.masthead, number].filter(Boolean).join(' ');
	});

	// Bar widths for the barcode drawing: [x, width]
	const BARS = [
		[0, 2],
		[4, 1],
		[7, 3],
		[12, 1],
		[15, 2],
		[19, 1],
		[22, 3],
		[27, 1],
		[30, 2],
		[34, 1],
		[37, 2],
		[41, 3],
		[46, 1],
		[49, 2],
		[53, 1],
		[56, 3],
		[61, 1],
		[64, 2],
		[68, 1],
		[71, 3]
	];
</script>

<div class="page" class:blank={!page} style:height="{height}px">
	{#if page}
		<!-- focus_x / focus_y pick the part of the photo that stays in view when cropped -->
		<!-- The cover loads first; the other pages load right after at low
		     priority (not lazily: pages out of sight are hidden, and hidden lazy
		     photos would only start loading when their page turns).
		     Decoding off the main thread keeps page turns smooth. -->
		<img
			src={page.src}
			alt={page.alt}
			bind:this={img}
			class:pending
			style:object-position="{page.focus_x}% {page.focus_y}%"
			loading="eager"
			fetchpriority={isCover ? 'high' : 'low'}
			decoding="async"
			draggable="false"
			onload={() => (pending = false)}
			onerror={() => (pending = false)}
		/>

		{#if isCover && issue}
			<!-- Dark fade at the top so the masthead and labels stay readable -->
			<div class="fade"></div>
			<div class="masthead">{issue.masthead}</div>
			<div class="small top-left">{issue.issue_label}</div>
			{#if issue.season_label}<div class="small top-right">{issue.season_label}</div>{/if}

			<div class="barcode" aria-hidden="true">
				<svg width="74" height="30" viewBox="0 0 74 30">
					<g fill="#111">
						{#each BARS as [x, width] (x)}<rect {x} {width} height="30" />{/each}
					</g>
				</svg>
				<span>{barcodeText}</span>
			</div>
		{/if}

		{#if page.credit}
			<div class="credit" class:right={creditRight}>{page.credit}</div>
		{/if}
	{/if}
</div>

<style>
	.page {
		position: relative;
		width: 520px;
		overflow: hidden;
		background: #1a1a1a;
	}

	/* Empty filler page: blank paper like an unprinted page */
	.page.blank {
		background: #f3f0e8;
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		user-select: none;
		transition: opacity 0.4s;
	}

	img.pending {
		opacity: 0;
	}

	.fade {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgb(0 0 0 / 0.35) 0%, rgb(0 0 0 / 0) 30%);
	}

	/* Big condensed title across the top of the cover */
	.masthead {
		position: absolute;
		top: 14px;
		left: 0;
		right: 0;
		text-align: center;
		font-family: Anton, Impact, 'Arial Narrow', sans-serif;
		font-size: 168px;
		line-height: 1;
		letter-spacing: 2px;
		color: #f1ece2;
	}

	/* Small mono text: credit, issue and season labels */
	.credit,
	.small {
		position: absolute;
		font-family: 'Space Mono', ui-monospace, Menlo, monospace;
		font-size: 11px;
		letter-spacing: 3px;
		line-height: 1.4;
		text-transform: uppercase;
		color: #fff;
		text-shadow: 0 1px 6px rgb(0 0 0 / 0.55);
	}

	.small {
		top: 22px;
		font-size: 10px;
	}

	.top-left {
		left: 24px;
	}

	.top-right {
		right: 24px;
	}

	.credit {
		bottom: 22px;
		left: 22px;
	}

	.credit.right {
		left: auto;
		right: 22px;
	}

	/* White barcode sticker in the bottom right of the cover */
	.barcode {
		position: absolute;
		right: 20px;
		bottom: 18px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 6px 8px 4px;
		background: #fff;
	}

	.barcode span {
		font-family: 'Space Mono', ui-monospace, Menlo, monospace;
		font-size: 7px;
		letter-spacing: 1px;
		line-height: 1.2;
		color: #111;
	}
</style>
