<!-- Admin preview of a project detail page: the same layout visitors get. -->

<script>
	import ProjectDetail from '#lib/components/ProjectDetail.svelte';

	let { data } = $props();
</script>

<ProjectDetail {...data} />
