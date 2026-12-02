<!-- Content creation grid (/work/content-creation). Filters: all, brands, concepts.
     The cards are shown as paper posters. -->

<script>
	import ProjectGrid from '#lib/components/ProjectGrid.svelte';

	let { data } = $props();
</script>

<ProjectGrid title="Content creation" {data} poster />
