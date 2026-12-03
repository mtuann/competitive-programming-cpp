<script lang="ts">
	/**
	 * Hydratable wrapper selecting a registered demo by name (props must be serializable for `client:`).
	 * `<ArrayPointersDemo client:visible name="sliding-min" lang="vi" />`
	 */
	import type { Lang } from '../../kit/types';
	import ArrayPointersEngine from './ArrayPointersEngine.svelte';
	import { apDemos, type ApDemoName } from './demos';

	let { name, lang = 'en' }: { name: ApDemoName; lang?: Lang } = $props();
	const demo = $derived(apDemos[name]);
</script>

{#key name}
	<ArrayPointersEngine demo={demo as never} {lang} />
{/key}
