<script lang="ts">
	/** Interactive Count-Min sketch (CountMin::add / estimate of the template, hashed mod 101). Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { cmDemo } from './streaming';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={cmDemo} {lang} />
