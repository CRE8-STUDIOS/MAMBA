<!--
  Admin → Portfolio (/admin/portfolio): the magazine on the Portfolio page:
  the cover texts and "on the site", the pages in reading order (each with a
  description, a credit and the point that stays in view on phones), and the
  page's words.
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

	// What a page is in the magazine, for the small line under it
	const role = (i, count) => (i === 0 ? 'Cover' : i === count - 1 ? 'Back cover' : `Page ${i + 1}`);
</script>

<svelte:head>
	<title>Portfolio · MAMBA admin</title>
</svelte:head>

<header>
	<h1>Portfolio</h1>
	<p class="lead">The magazine visitors flip through.</p>
</header>

<Notice {form} />

{#if !issue}
	<section class="card">
		<h2>No magazine yet</h2>
		<p class="lead">Create it, then add the pages.</p>
		<form method="POST" action="?/createIssue" use:enhance>
			<button class="button" type="submit">Create the magazine</button>
		</form>
	</section>
{:else}
	<form method="POST" action="?/issue" use:enhance={keep} class="card">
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
		<button class="button" type="submit">Save cover</button>
	</form>

	<section class="card">
		<h2>Pages</h2>
		<p class="lead">
			In reading order: the first is the cover, the last the back cover. Use the arrows to change
			the order.
		</p>

		{#if data.pages.length}
			<ul class="pages">
				{#each data.pages as page, i (page.id)}
					<li>
						<img src={page.url} alt="" style:object-position="{page.focus_x}% {page.focus_y}%" />
						<div class="row">
							<strong>{role(i, data.pages.length)}</strong>
							<RowActions
								id={page.id}
								first={i === 0}
								last={i === data.pages.length - 1}
								what={role(i, data.pages.length).toLowerCase()}
							/>
						</div>
						<form method="POST" action="?/page" use:enhance={keep}>
							<input type="hidden" name="id" value={page.id} />
							<label>
								Description <input name="alt" value={page.alt} placeholder="What's on the page" />
							</label>
							<label>
								Credit <input name="credit" value={page.credit ?? ''} placeholder="PUMA" />
							</label>
							<details>
								<summary class="hint">Crop on phones</summary>
								<p class="hint">
									The point that stays in view: 0 = left/top, 50 = middle, 100 = right/bottom.
								</p>
								<div class="focus">
									<label>
										Across <input
											name="focus_x"
											type="number"
											inputmode="numeric"
											min="0"
											max="100"
											value={page.focus_x}
										/>
									</label>
									<label>
										Down <input
											name="focus_y"
											type="number"
											inputmode="numeric"
											min="0"
											max="100"
											value={page.focus_y}
										/>
									</label>
								</div>
							</details>
							<button class="button quiet" type="submit">Save page</button>
						</form>
					</li>
				{/each}
			</ul>
		{/if}

		<form method="POST" action="?/add" enctype="multipart/form-data" use:enhance>
			<MultiUpload label="Add pages" folder={issue.slug} bucket="magazine" />
		</form>
	</section>
{/if}

<PageTexts page="portfolio" saved={data.texts} />

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: 1rem;
	}

	.check {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.pages {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 1.5rem;
	}

	.pages li {
		display: grid;
		gap: 0.6rem;
		align-content: start;
	}

	.pages img {
		width: 100%;
		aspect-ratio: 3 / 4;
		border-radius: 12px;
		object-fit: cover;
		box-shadow: var(--admin-shadow);
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.pages form {
		display: grid;
		gap: 0.6rem;
	}

	summary {
		cursor: pointer;
		width: fit-content;
	}

	details {
		display: grid;
		gap: 0.5rem;
	}

	.focus {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}
</style>
