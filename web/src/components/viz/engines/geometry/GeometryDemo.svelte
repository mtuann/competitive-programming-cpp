<script lang="ts">
	/**
	 * Hydratable wrapper selecting a registered demo by name (props must be serializable for `client:`).
	 * `<GeometryDemo client:visible name="convex-hull" lang="vi" />`
	 */
	import type { Lang } from '../../kit/types';
	import GeometryEngine from './GeometryEngine.svelte';
	import { geoDemos, type GeoDemoName } from './demos';

	let { name, lang = 'en' }: { name: GeoDemoName; lang?: Lang } = $props();
	const demo = $derived(geoDemos[name]);
</script>

{#key name}
	<GeometryEngine demo={demo as never} {lang} />
{/key}
