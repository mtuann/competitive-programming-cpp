<script lang="ts">
	/**
	 * Hydratable wrapper selecting a registered demo by name (props must be serializable for `client:`).
	 * `<StringsDemo client:visible name="kmp" lang="vi" />`
	 */
	import type { Lang } from '../../kit/types';
	import StringsEngine from './StringsEngine.svelte';
	import { strDemos, type StrDemoName } from './demos';

	let { name, lang = 'en' }: { name: StrDemoName; lang?: Lang } = $props();
	const demo = $derived(strDemos[name]);
</script>

{#key name}
	<StringsEngine demo={demo as never} {lang} />
{/key}
