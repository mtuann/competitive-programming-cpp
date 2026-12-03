<script lang="ts">
	/**
	 * Arrow-head `<marker>`s, one per mark colour, for one SVG. Put it inside the SVG (it renders `<defs>`)
	 * and point paths at it with `marker-end={arrowUrl(uid, mark, prefix)}` from kit/arrows.ts.
	 * `uid` = `$props.id()` of the drawing component, so ids are unique per instance and hydration-safe.
	 */
	import { ARROW_KEYS, arrowId, type ArrowKey } from './arrows';
	import { markStroke } from './marks';

	interface Props {
		uid: string;
		/** Id prefix (default 'cpv-head'); use the same one in `arrowUrl`. */
		prefix?: string;
		/** Which colours to define (default: every mark plus `none`). */
		marks?: readonly ArrowKey[];
		/** Head length and width in drawing units (default 10). */
		size?: number;
		/**
		 * Where the head attaches, in the 0..10 head box: 0 (default) = the path ends at the head's base, so
		 * stop the path `size` short of the target; 9–10 = the path ends at the tip.
		 */
		refX?: number;
	}
	let { uid, prefix = 'cpv-head', marks = ARROW_KEYS, size = 10, refX = 0 }: Props = $props();
</script>

<defs>
	{#each marks as m (m)}
		<marker id={arrowId(uid, m, prefix)} viewBox="0 0 10 10" {refX} refY="5" markerUnits="userSpaceOnUse" markerWidth={size} markerHeight={size} orient="auto">
			<path d="M0 1 L10 5 L0 9 z" fill={markStroke[m]} />
		</marker>
	{/each}
</defs>
