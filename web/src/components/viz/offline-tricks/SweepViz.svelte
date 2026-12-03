<script lang="ts">
	/** Interactive right-endpoint sweep of Distinct Values Queries. Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { sweepDemo } from './sweep';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={sweepDemo} {lang} />
