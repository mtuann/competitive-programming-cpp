<script lang="ts">
	import StringsEngine from '../engines/strings/StringsEngine.svelte';
	import type { Lang } from '../kit/types';
	import { hashPageDemo } from './demos';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<StringsEngine demo={hashPageDemo} {lang} />
