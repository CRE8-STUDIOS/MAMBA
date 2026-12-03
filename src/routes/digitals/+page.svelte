<!--
  Digitals page: portrait with name, measurements, bio and links, then the
  2x2 photo grid and the introduction video. Data comes from +page.server.js.
-->

<script>
	import DigitalsIntro from '#lib/components/DigitalsIntro.svelte';
	import DigitalsGrid from '#lib/components/DigitalsGrid.svelte';
	import IntroVideo from '#lib/components/IntroVideo.svelte';
	import { t } from '#lib/texts.js';

	let { data } = $props();
</script>

<svelte:head>
	<title>{t(data.texts, 'menu.digitals')} · MAMBA</title>
	<meta name="description" content={t(data.texts, 'meta.digitals_description')} />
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
