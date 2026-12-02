<!--
  Top of the Digitals page: portrait on the left; name, measurements, bio and
  links on the right. On phones it stacks: name, portrait, then the rest.
-->

<script>
	import { reveal } from '#lib/reveal.js';

	let { name, portrait, measurements, intro, links } = $props();

	// Name split on the first space so it sits on two lines ("Nayome / Kaia")
	const [first, ...rest] = $derived(name.split(' '));
</script>

<section class="split">
	<div class="portrait" use:reveal>
		{#if portrait}
			<img src={portrait} alt={name} loading="eager" fetchpriority="high" />
		{/if}
	</div>

	<div class="info">
		<h1 class="font-display">
			{first}{#if rest.length}<br />{rest.join(' ')}{/if}
		</h1>

		<div class="copy">
			<!-- 4 rows, filled column by column -->
			<dl class="measurements">
				{#each measurements as { label, value } (label)}
					<div class="label">
						<dt>{label}</dt>
						<dd>{value}</dd>
					</div>
				{/each}
			</dl>

			<div class="text">
				{#each intro as paragraph, i (i)}
					<p>{paragraph}</p>
				{/each}
			</div>

			<nav class="links" aria-label="More">
				{#each links as { href, label, external } (label)}
					<a
						class="label"
						{href}
						target={external ? '_blank' : undefined}
						rel={external ? 'noopener' : undefined}
					>
						{label}
					</a>
				{/each}
			</nav>
		</div>
	</div>
</section>

<style>
	/* Two columns: portrait 2 parts, text 3 parts */
	.split {
		display: grid;
		grid-template-columns: 2fr 3fr;
		align-items: start;
		gap: var(--space-lg) clamp(2rem, 5vw, 6rem);
		margin-bottom: var(--space-2xl);
		padding: var(--space-lg) var(--page-gutter) 0;
	}

	.portrait {
		position: relative;
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background: var(--color-surface);
	}

	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.info {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
	}

	h1 {
		font-size: var(--text-2xl);
		line-height: 0.9;
	}

	.copy {
		display: flex;
		flex-direction: column;
		gap: inherit;
	}

	/* Small uppercase text shared by measurements and links */
	.label {
		font-size: 0.875rem;
		line-height: 1.6;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.measurements {
		display: grid;
		grid-auto-flow: column;
		grid-template-rows: repeat(4, auto);
		grid-auto-columns: 1fr;
		gap: 0.25em var(--space-sm);
	}

	dt,
	dd {
		display: inline;
	}

	dt::after {
		content: ':';
	}

	.text {
		max-width: 60ch;
		font-size: 0.875rem;
		line-height: 2.4;
		text-transform: uppercase;
	}

	.text p + p {
		margin-top: 2em;
	}

	.links {
		display: flex;
		justify-content: space-between;
		gap: var(--space-sm);
		max-width: 60ch;
	}

	/* Graffiti words in red, like the menu links in their hover colour.
	   --text-md is the "link row" size from the Figma tokens. */
	.links a {
		font-family: var(--font-graffiti);
		font-size: var(--text-md);
		line-height: 1.2;
		letter-spacing: 0;
		color: var(--color-accent);
		transition: opacity var(--duration) var(--ease-out);
	}

	/* Already red, so hover fades them a little instead */
	.links a:hover,
	.links a:focus-visible {
		opacity: 0.7;
	}

	/* Desktop: portrait capped, measurements spread over three columns */
	@media (min-width: 1025px) {
		.portrait {
			max-width: 560px;
		}

		.info {
			max-width: 760px;
			gap: clamp(2.5rem, 3vw, 3rem);
		}

		.measurements {
			grid-template-columns: repeat(3, auto);
			justify-content: space-between;
			gap: 0 var(--space-lg);
			max-width: 60ch;
		}

		.measurements .label {
			line-height: 2.2;
		}
	}

	/* Tablet: measurements in rows of four, label and value never split */
	@media (max-width: 1024px) {
		.split {
			grid-template-columns: 40% 1fr;
			column-gap: var(--space-lg);
		}

		.info {
			gap: var(--space-lg);
		}

		.measurements {
			grid-auto-flow: row;
			grid-template-rows: none;
			grid-template-columns: repeat(4, auto);
		}

		dt::after {
			content: '';
		}

		dt,
		dd {
			white-space: nowrap;
		}

		dt {
			margin-right: 0.4em;
		}
	}

	/* Small tablets: shrink the measurements so four still fit on a row */
	@media (min-width: 601px) and (max-width: 900px) {
		.measurements .label {
			font-size: min(0.875rem, calc(1.45vw - 1px));
		}
	}

	/* Next to the text the portrait is as tall as the text column */
	@media (min-width: 601px) {
		.portrait {
			align-self: stretch;
			aspect-ratio: auto;
		}
	}

	/* Phones: one column, name above the portrait on one line */
	@media (max-width: 600px) {
		.split {
			grid-template-columns: 1fr;
			padding-top: var(--space-sm);
		}

		.info {
			display: contents;
		}

		h1 {
			order: -1;
			font-size: clamp(2rem, 9vw, 3rem);
		}

		h1 br {
			display: none;
		}

		.measurements {
			grid-template-columns: repeat(2, 1fr);
		}

		.links {
			flex-wrap: wrap;
		}
	}
</style>
