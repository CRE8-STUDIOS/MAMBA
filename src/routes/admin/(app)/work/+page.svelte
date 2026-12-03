<!--
  Admin → Work (/admin/work): the two photos of the /work page, and both
  project lists. Each project: open to edit, publish/hide, move, delete; a
  form under each list adds a new one.
-->

<script>
	import { enhance } from '$app/forms';
	import MediaField from '#lib/components/admin/MediaField.svelte';
	import Notice from '#lib/components/admin/Notice.svelte';
	import PageTexts from '#lib/components/admin/PageTexts.svelte';
	import RowActions from '#lib/components/admin/RowActions.svelte';

	let { data, form } = $props();

	const sections = $derived([
		{ category: 'modelling', title: 'Modelling', projects: data.modelling },
		{ category: 'content_creation', title: 'Content creation', projects: data.content }
	]);
</script>

<svelte:head>
	<title>Work · MAMBA admin</title>
</svelte:head>

<h1 class="font-display">Work</h1>
<Notice {form} />

<form
	method="POST"
	action="?/covers"
	enctype="multipart/form-data"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
	class="covers"
>
	<h2>Photos on the Work page</h2>
	<input type="hidden" name="id" value={data.profile.id} />
	<div class="grid">
		<MediaField
			label="Model panel"
			name="work_modelling_cover_url"
			value={data.profile.work_modelling_cover_url}
			folder="work"
		/>
		<MediaField
			label="Content creation panel"
			name="work_content_cover_url"
			value={data.profile.work_content_cover_url}
			folder="work"
		/>
	</div>
	<button class="button" type="submit">Save photos</button>
</form>

{#each sections as section (section.category)}
	<section class="list">
		<h2>{section.title}</h2>

		{#if section.projects.length}
			<ul>
				{#each section.projects as project, i (project.id)}
					<li>
						{#if project.cover_image_url}
							<img src={project.cover_image_url} alt="" />
						{:else}
							<span class="no-photo"></span>
						{/if}

						<a class="title" href="/admin/work/{project.id}">{project.title}</a>
						<span class="type">{project.type}</span>

						<form method="POST" action="?/publish" use:enhance>
							<input type="hidden" name="id" value={project.id} />
							<input type="hidden" name="publish" value={String(!project.is_published)} />
							<button
								class="status"
								class:live={project.is_published}
								title={project.is_published ? 'Click to hide' : 'Click to publish'}
							>
								{project.is_published ? 'Live' : 'Hidden'}
							</button>
						</form>

						<RowActions
							id={project.id}
							first={i === 0}
							last={i === section.projects.length - 1}
							what={`“${project.title}” and all its photos`}
						/>
					</li>
				{/each}
			</ul>
		{:else}
			<p>No projects yet.</p>
		{/if}

		<form method="POST" action="?/create" use:enhance class="create">
			<input type="hidden" name="category" value={section.category} />
			<label>
				New project
				<input name="title" required placeholder="Title, e.g. PUMA X HORATI" />
			</label>
			<button class="button" type="submit">Add</button>
		</form>
	</section>
{/each}

<PageTexts page="work" saved={data.texts} />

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

	.covers {
		display: grid;
		gap: var(--space-md);
		max-width: 60rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: var(--space-lg);
	}

	.list {
		display: grid;
		gap: var(--space-md);
		max-width: 60rem;
		margin-top: var(--space-2xl);
	}

	ul {
		display: grid;
		gap: var(--space-xs);
	}

	li {
		display: grid;
		grid-template-columns: 3rem 1fr auto auto auto;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-xs) var(--space-sm);
		border-radius: 4px;
		background-color: var(--color-surface);
	}

	li img,
	.no-photo {
		width: 3rem;
		aspect-ratio: 3 / 4;
		object-fit: cover;
		background-color: var(--color-grey-dark);
	}

	.title {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.type {
		font-size: 0.875rem;
		text-transform: uppercase;
	}

	.status {
		padding: 0.3em 0.9em;
		border: 1px solid var(--color-black);
		border-radius: 999px;
		font-size: 0.8rem;
		text-transform: uppercase;
	}

	.status.live {
		background-color: var(--color-black);
		color: var(--color-white);
	}

	.create {
		display: flex;
		align-items: end;
		gap: var(--space-sm);
		max-width: 32rem;
	}

	.create label {
		flex: 1;
	}

	@media (max-width: 700px) {
		li {
			grid-template-columns: 3rem 1fr auto;
		}

		.type {
			display: none;
		}
	}
</style>
