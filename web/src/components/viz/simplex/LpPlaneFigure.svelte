<script lang="ts">
	/** Overview figure of the Simplex page: the feasible polygon and the simplex path (static, no client JS). */
	import Figure from '../kit/stepper/Figure.svelte';
	import Plane from '../engines/geometry/Plane.svelte';
	import type { Lang } from '../kit/types';
	import { overviewCaption, overviewLegend, overviewScene } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<Figure {lang} legend={overviewLegend(lang)} caption={overviewCaption(lang)}>
	<Plane scene={overviewScene(lang)} {lang} maxWidth={520} />
</Figure>
