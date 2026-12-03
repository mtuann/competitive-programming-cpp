<script lang="ts">
	/** Binary Trie / XOR Queries visualizer: the strings engine with btxDemo (runs binary-trie-xor.cpp's lines). */
	import StringsEngine from '../engines/strings/StringsEngine.svelte';
	import type { Lang } from '../kit/types';
	import { btxDemo } from './demo';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<StringsEngine demo={btxDemo} {lang} />
