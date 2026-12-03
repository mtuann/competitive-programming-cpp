<script lang="ts">
	import PairingViz from '../engines/pairing/PairingViz.svelte';
	import type { Lang } from '../kit/types';
	import { hkDef } from './hopcroft-karp';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<PairingViz def={hkDef} {lang} />
