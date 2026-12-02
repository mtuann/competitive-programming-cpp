<script lang="ts">
	/**
	 * Hydratable wrapper selecting a registered demo by name (props must be serializable for `client:`).
	 * `<SegTreeDemo client:visible name="lazy" lang="vi" />`
	 */
	import type { Lang } from '../../kit/types';
	import SegTreeEngine from './SegTreeEngine.svelte';
	import { stDemos, type StDemoName } from './demos';

	let { name, lang = 'en' }: { name: StDemoName; lang?: Lang } = $props();
	const demo = $derived(stDemos[name]);
</script>

{#key name}
	<SegTreeEngine demo={demo as never} {lang} />
{/key}
