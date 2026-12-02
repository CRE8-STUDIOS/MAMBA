<!--
  Digitals page: portrait with name, measurements, bio and links, then the
  2x2 photo grid and the introduction video. Data comes from +page.server.js.
-->

<script>
	import DigitalsIntro from '#lib/components/DigitalsIntro.svelte';
	import DigitalsGrid from '#lib/components/DigitalsGrid.svelte';
	import IntroVideo from '#lib/components/IntroVideo.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>Digitals · MAMBA</title>
	<meta name="description" content="MAMBA digitals: measurements, sizes and natural photos." />
</svelte:head>

<DigitalsIntro
	name={data.name}
	portrait={data.portrait}
	measurements={data.measurements}
	intro={data.intro}
	links={data.links}
/>
<DigitalsGrid photos={data.photos} />
<IntroVideo video={data.video} />
