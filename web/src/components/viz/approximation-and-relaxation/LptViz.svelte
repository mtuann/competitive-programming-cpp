<script lang="ts">
	import TimelineEngine from '../engines/timeline/TimelineEngine.svelte';
	import type { Lang } from '../kit/types';
	import { lptDemo } from './lpt';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TimelineEngine demo={lptDemo} {lang} />
