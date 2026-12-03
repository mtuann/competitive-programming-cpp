<script lang="ts">
	import PairingViz from '../engines/pairing/PairingViz.svelte';
	import type { Lang } from '../kit/types';
	import { gsDef } from './gale-shapley';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<PairingViz def={gsDef} {lang} />
