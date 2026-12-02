<script lang="ts">
	/**
	 * Hydratable wrapper selecting a registered demo by name (props must be serializable for `client:`).
	 * `<TimelineDemo client:visible name="max-overlap" lang="vi" />`
	 */
	import type { Lang } from '../../kit/types';
	import TimelineEngine from './TimelineEngine.svelte';
	import { tlDemos, type TlDemoName } from './demos';

	let { name, lang = 'en' }: { name: TlDemoName; lang?: Lang } = $props();
	const demo = $derived(tlDemos[name]);
</script>

{#key name}
	<TimelineEngine demo={demo as never} {lang} />
{/key}
