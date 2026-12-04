<script lang="ts">
	import StringsEngine from '../engines/strings/StringsEngine.svelte';
	import type { Lang } from '../kit/types';
	import { duvalDemo } from './duval';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<StringsEngine demo={duvalDemo} {lang} />
