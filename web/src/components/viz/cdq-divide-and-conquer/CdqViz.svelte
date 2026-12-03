<script lang="ts">
	/** Interactive CDQ divide and conquer on 3D dominance. Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { cdqDemo } from './cdq';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={cdqDemo} {lang} />
