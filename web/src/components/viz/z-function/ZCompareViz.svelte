<script lang="ts">
	import StringsEngine from '../engines/strings/StringsEngine.svelte';
	import type { Lang } from '../kit/types';
	import { zPageCompareDemo } from './demos';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<StringsEngine demo={zPageCompareDemo} {lang} />
