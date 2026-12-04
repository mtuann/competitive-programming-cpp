<script lang="ts">
	/** `<BigIntViz client:visible lang="en" />`: add_abs, sub_abs, mul_abs and divmod_small in base 100 (array-pointers engine). */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { bigDemo } from './big-integer';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={bigDemo} {lang} />
