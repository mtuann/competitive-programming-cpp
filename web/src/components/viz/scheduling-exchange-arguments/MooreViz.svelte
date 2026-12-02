<script lang="ts">
	import TimelineEngine from '../engines/timeline/TimelineEngine.svelte';
	import type { Lang } from '../kit/types';
	import { mooreDemo } from './moore';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TimelineEngine demo={mooreDemo} {lang} />
