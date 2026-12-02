<script lang="ts">
	import TimelineEngine from '../engines/timeline/TimelineEngine.svelte';
	import type { Lang } from '../kit/types';
	import { edfDemo } from './edf';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TimelineEngine demo={edfDemo} {lang} />
