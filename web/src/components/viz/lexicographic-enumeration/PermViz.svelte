<script lang="ts">
	/** Visualizer of the Lexicographic Enumeration page: one CSES Permutation Order query, unrank or rank. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { permDemo } from './perm';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={permDemo} {lang} />
