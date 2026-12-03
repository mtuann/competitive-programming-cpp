<script lang="ts">
	import PairingViz from '../engines/pairing/PairingViz.svelte';
	import type { Lang } from '../kit/types';
	import { kuhnDef } from './kuhn';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<PairingViz def={kuhnDef} {lang} />
