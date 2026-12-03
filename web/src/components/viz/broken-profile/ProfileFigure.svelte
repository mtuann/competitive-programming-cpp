<script lang="ts">
	/** A static figure of the broken profile (no client JS): one state of ProfileView with a legend and a caption. */
	import Figure from '../kit/stepper/Figure.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import ProfileView from './ProfileView.svelte';
	import type { ProfileState } from './broken-profile';

	interface Props {
		state: ProfileState;
		lang?: Lang;
		legend?: (Mark | { mark: Mark; label: string })[];
		caption?: string;
		title?: string;
		showTable?: boolean;
	}
	let { state, lang = 'en', legend = [], caption, title, showTable = true }: Props = $props();
</script>

<Figure {lang} {legend} {caption}>
	<div class="pf">
		{#if title}<p class="pf-title">{title}</p>{/if}
		<ProfileView {state} {lang} {showTable} />
	</div>
</Figure>

<style>
	.pf {
		display: grid;
		gap: 0.4rem;
	}
	.pf-title {
		margin: 0;
		font-size: var(--sl-text-sm);
		font-weight: 600;
	}
</style>
