<script lang="ts">
	/** One static geometry frame of this page (no JS): use WITHOUT `client:` in MDX. */
	import GeometryView from '../engines/geometry/GeometryView.svelte';
	import type { GeoFrame } from '../engines/geometry/types';
	import Figure from '../kit/stepper/Figure.svelte';
	import type { Lang } from '../kit/types';
	let { frame, lang = 'en' }: { frame: GeoFrame; lang?: Lang } = $props();
</script>

<Figure {lang} caption={frame.scene.title}>
	<GeometryView {frame} {lang} />
</Figure>
