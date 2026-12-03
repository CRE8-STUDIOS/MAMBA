<!--
  Admin → Work (/admin/work): the two photos of the /work page, both project
  lists (open to edit, on/off the site, move, delete, add a new one) and the
  page's words.
-->

<script>
	import { enhance } from '$app/forms';
	import { isVideo } from '#lib/video.js';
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

<header>
	<h1>Work</h1>
	<p class="lead">Your projects, in the order they show on the site.</p>
</header>

<Notice {form} />

{#each sections as section (section.category)}
	<section class="card">
		<h2>{section.title}</h2>

		{#if section.projects.length}
			<ul class="projects">
				{#each section.projects as project, i (project.id)}
					<li>
						<a class="project" href="/admin/work/{project.id}">
							{#if isVideo(project.cover_image_url)}
								<video src={project.cover_image_url} muted preload="metadata"></video>
							{:else if project.cover_image_url}
								<img src={project.cover_image_url} alt="" />
							{:else}
								<span class="no-photo" aria-hidden="true"></span>
							{/if}
							<span>
								<strong>{project.title}</strong>
								<span class="hint">{project.type} · Edit →</span>
							</span>
						</a>

						<!-- On/off the site, as a little switch -->
						<form method="POST" action="?/publish" use:enhance>
							<input type="hidden" name="id" value={project.id} />
							<input type="hidden" name="publish" value={String(!project.is_published)} />
							<button
								class="switch"
								role="switch"
								aria-checked={project.is_published}
								aria-label="On the site: {project.title}"
							>
								<span class="knob" aria-hidden="true"></span>
								<span class="hint">{project.is_published ? 'On the site' : 'Hidden'}</span>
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
			<p class="hint">No projects yet. Add the first one below.</p>
		{/if}

		<form method="POST" action="?/create" use:enhance class="create">
			<input type="hidden" name="category" value={section.category} />
			<label>
				<span class="visually-hidden">Title of the new {section.title.toLowerCase()} project</span>
				<input name="title" required placeholder="New project title, e.g. PUMA X HORATI" />
			</label>
			<button class="button" type="submit">+ Add project</button>
		</form>
	</section>
{/each}

<form
	method="POST"
	action="?/covers"
	enctype="multipart/form-data"
	use:enhance={() =>
		({ update }) =>
			update({ reset: false })}
	class="card"
>
	<h2>The two panels on the Work page</h2>
	<p class="lead">The big panels visitors choose from. Each can be a photo or a video.</p>
	<input type="hidden" name="id" value={data.profile.id} />
	<div class="grid">
		<MediaField
			label="Model panel"
			name="work_modelling_cover_url"
			value={data.profile.work_modelling_cover_url}
			folder="work"
			accept="image/*,video/*"
			shape="3 / 4"
		/>
		<MediaField
			label="Content creation panel"
			name="work_content_cover_url"
			value={data.profile.work_content_cover_url}
			folder="work"
			accept="image/*,video/*"
			shape="3 / 4"
		/>
	</div>
	<button class="button" type="submit">Save panels</button>
</form>

<PageTexts page="work" saved={data.texts} />

<style>
	.projects {
		display: grid;
	}

	.projects li {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: center;
		gap: 1rem;
		padding-block: 0.75rem;
		border-bottom: 1px solid var(--admin-line);
	}

	.projects li:first-child {
		border-top: 1px solid var(--admin-line);
	}

	.project {
		display: flex;
		align-items: center;
		gap: 1rem;
		min-width: 0;
		border-radius: 10px;
	}

	.project > span {
		display: grid;
		min-width: 0;
	}

	.project strong {
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.project:hover strong {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.project img,
	.project video,
	.no-photo {
		flex: none;
		width: 3.25rem;
		aspect-ratio: 3 / 4;
		border-radius: 8px;
		object-fit: cover;
		background-color: var(--admin-soft);
	}

	/* The on/off switch */
	.switch {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.knob {
		position: relative;
		width: 2.4rem;
		height: 1.4rem;
		border-radius: 999px;
		background-color: var(--admin-line);
		transition: background-color 0.2s;
	}

	.knob::after {
		content: '';
		position: absolute;
		top: 0.2rem;
		left: 0.2rem;
		width: 1rem;
		height: 1rem;
		border-radius: 50%;
		background-color: var(--color-white);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
		transition: translate 0.2s;
	}

	.switch[aria-checked='true'] .knob {
		background-color: #2f9e5b;
	}

	.switch[aria-checked='true'] .knob::after {
		translate: 1rem 0;
	}

	.switch .hint {
		width: 5.5rem;
	}

	.create {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.create label {
		flex: 1 1 16rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 16rem));
		gap: 1.5rem;
	}

	@media (max-width: 700px) {
		.projects li {
			grid-template-columns: 1fr auto;
		}

		.projects li :global(.actions) {
			grid-column: 1 / -1;
			justify-content: end;
		}

		.switch .hint {
			display: none;
		}
	}
</style>
