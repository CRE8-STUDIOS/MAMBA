<!--
  Admin → Portfolio (/admin/portfolio): the magazine on the Portfolio page.
  The cover texts and "published", then the pages in reading order (the
  first is the cover, the last the back cover), each with a description, a
  credit and the point of the photo that stays in view on phones.
-->

<script>
	import { enhance } from '$app/forms';
	import MultiUpload from '#lib/components/admin/MultiUpload.svelte';
	import Notice from '#lib/components/admin/Notice.svelte';
	import PageTexts from '#lib/components/admin/PageTexts.svelte';
	import RowActions from '#lib/components/admin/RowActions.svelte';

	let { data, form } = $props();
	const issue = $derived(data.issue);

	const keep =
		() =>
		({ update }) =>
			update({ reset: false });
</script>

<svelte:head>
	<title>Portfolio · MAMBA admin</title>
</svelte:head>

<h1 class="font-display">Portfolio</h1>
<Notice {form} />

{#if !issue}
	<p>There is no magazine yet.</p>
	<form method="POST" action="?/createIssue" use:enhance>
		<button class="button" type="submit">Create the magazine</button>
	</form>
{:else}
	<form method="POST" action="?/issue" use:enhance={keep} class="editor">
		<h2>Cover</h2>
		<input type="hidden" name="id" value={issue.id} />
		<div class="grid">
			<label>Big title <input name="masthead" value={issue.masthead} /></label>
			<label>Issue <input name="issue_label" value={issue.issue_label} required /></label>
			<label>
				Season <input
					name="season_label"
					value={issue.season_label ?? ''}
					placeholder="Spring 2026"
				/>
			</label>
		</div>
		<label class="check">
			<input type="checkbox" name="is_published" checked={issue.is_published} />
			Show on the site
		</label>
		<button class="button" type="submit">Save</button>
	</form>

	<section class="pages">
		<h2>Pages</h2>
		<p class="hint">
			In reading order: the first is the cover, the last the back cover. "Focus" is the point that
			stays in view when phones crop the photo (0 0 = top left, 50 50 = middle).
		</p>

		<ol>
			{#each data.pages as page, i (page.id)}
				<li>
					<span class="number">{i + 1}</span>
					<img src={page.url} alt="" style:object-position="{page.focus_x}% {page.focus_y}%" />
					<form method="POST" action="?/page" use:enhance={keep}>
						<input type="hidden" name="id" value={page.id} />
						<label class="grow">
							Description
							<input name="alt" value={page.alt} placeholder="What's on the page" />
						</label>
						<label>
							Credit <input name="credit" value={page.credit ?? ''} placeholder="PUMA" />
						</label>
						<label class="small">
							Focus ←→ <input name="focus_x" type="number" min="0" max="100" value={page.focus_x} />
						</label>
						<label class="small">
							Focus ↑↓ <input name="focus_y" type="number" min="0" max="100" value={page.focus_y} />
						</label>
						<button class="button quiet" type="submit">Save</button>
					</form>
					<RowActions
						id={page.id}
						first={i === 0}
						last={i === data.pages.length - 1}
						what="page {i + 1}"
					/>
				</li>
			{/each}
		</ol>

		<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
			<MultiUpload label="Add pages" folder={issue.slug} bucket="magazine" />
		</form>
	</section>
{/if}

<PageTexts page="portfolio" saved={data.texts} />

<style>
	h1 {
		margin-bottom: var(--space-md);
		font-size: var(--text-lg);
	}

	h2 {
		font-family: var(--font-body);
		font-size: 1rem;
		letter-spacing: var(--tracking-body);
	}

	.editor {
		display: grid;
		gap: var(--space-sm);
		max-width: 60rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: var(--space-md);
	}

	.check {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		margin-block: var(--space-sm);
	}

	.hint {
		max-width: 50rem;
		font-size: 0.875rem;
	}

	.pages {
		display: grid;
		gap: var(--space-md);
		max-width: 70rem;
		margin-top: var(--space-2xl);
	}

	ol {
		display: grid;
		gap: var(--space-sm);
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 1.5rem 5rem 1fr auto;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-sm);
		border-radius: 4px;
		background-color: var(--color-surface);
	}

	li img {
		width: 5rem;
		aspect-ratio: 3 / 4;
		object-fit: cover;
	}

	li form {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--space-sm);
	}

	.grow {
		flex: 1 1 12rem;
	}

	.small {
		width: 6.5rem;
	}

	@media (max-width: 700px) {
		li {
			grid-template-columns: 1.5rem 4rem 1fr;
		}

		li img {
			width: 4rem;
		}

		li form {
			grid-column: 1 / -1;
		}
	}
</style>
