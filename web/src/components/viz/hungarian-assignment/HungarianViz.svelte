<script lang="ts">
	import PairingViz from '../engines/pairing/PairingViz.svelte';
	import type { Lang } from '../kit/types';
	import { hungarianDef } from './hungarian';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<PairingViz def={hungarianDef} {lang} />
