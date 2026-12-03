<script lang="ts">
	import StringsEngine from '../engines/strings/StringsEngine.svelte';
	import type { Lang } from '../kit/types';
	import { manacherDemo } from './demo';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<StringsEngine demo={manacherDemo} {lang} />
