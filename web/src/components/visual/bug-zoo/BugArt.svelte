<script lang="ts">
	/**
	 * Bug Zoo creature drawings, one per bug id (bugs.ts). Same visual language as the duck: warm dark ink outline,
	 * flat fills with one shade, round geometry, no text inside the art. Static SVG (no client JS).
	 */
	import { BUGS, isBugId, type BugId, type Lang } from './bugs';

	interface Props {
		bug: BugId;
		size?: number;
		lang?: Lang;
		decorative?: boolean;
		class?: string;
	}
	let { bug, size = 96, lang = 'en', decorative = false, class: klass = '' }: Props = $props();

	const id: BugId = $derived(isBugId(bug) ? bug : 'overflow');
	const info = $derived(BUGS[id]);
	const small = $derived(size < 44);
	const label = $derived(info.name[lang] ?? info.name.en);
	const TENTACLES = ['M30 46 C18 58 8 60 4 76', 'M40 52 C38 68 28 80 26 98', 'M56 52 C58 68 68 80 70 98', 'M66 46 C78 58 88 60 92 76'];
	const LEECH = 'M10 74 C20 60 36 82 52 68 C62 60 70 58 76 60';
</script>

{#snippet eye(x: number, y: number, r: number, dx = 0, dy = 0)}
	<circle class="sclera" cx={x} cy={y} r={r} />
	<circle class="pupil" cx={x + dx} cy={y + dy} r={r * 0.56} />
	<circle class="spark" cx={x + dx + r * 0.2} cy={y + dy - r * 0.24} r={r * 0.2} />
{/snippet}

<svg
	class={`cp-bug ${small ? 'is-small' : ''} ${klass}`}
	width={size}
	height={size}
	viewBox="0 0 96 96"
	role={decorative ? undefined : 'img'}
	aria-hidden={decorative ? 'true' : undefined}
	aria-label={decorative ? undefined : label}
	style={`--c:${info.color}`}
	data-bug={id}
>
	{#if !decorative}<title>{label}</title>{/if}

	{#if id === 'overflow'}
		<!-- an ogre bulging out of a jar too small for it; the lid pops off -->
		<g class="detail"><path class="pop" d="M80 22 L86 18 M84 30 L92 29 M72 14 L74 8" /></g>
		<g transform="rotate(32 80 10)"><rect class="jarlid" x="68" y="6" width="26" height="7" rx="3" /><rect class="jarlid" x="77" y="2" width="8" height="5" rx="2" /></g>
		<path class="c" d="M12 52 C4 36 14 12 36 9 C44 8 52 8 60 9 C82 12 92 36 84 52 Z" />
		<path class="c-shade" d="M14 50 C10 40 12 30 18 24 C16 34 20 44 30 50 Z" />
		<path class="ink-fill c" d="M12 52 C4 36 14 12 36 9 C44 8 52 8 60 9 C82 12 92 36 84 52" />
		<path class="horn" d="M30 13 L27 3 L36 10 Z" />
		<path class="horn" d="M66 13 L69 3 L60 10 Z" />
		<rect class="c" x="22" y="54" width="52" height="36" rx="9" />
		<rect class="glass" x="22" y="54" width="52" height="36" rx="9" />
		<path class="glint" d="M29 62 L29 80" />
		<rect class="rim" x="16" y="47" width="64" height="9" rx="4.5" />
		<circle class="c hand" cx="16" cy="49" r="6" />
		<circle class="c hand" cx="80" cy="49" r="6" />
		{@render eye(36, 28, 7, 1.5, 1)}
		{@render eye(60, 28, 7, -1.5, 1)}
		<path class="brow" d="M26 18 L42 22 M70 18 L54 22" />
		<path class="mouth" d="M32 38 C40 46 56 46 64 38 Z" />
		<path class="tooth" d="M35 41 L37 34 L40 42 Z M61 41 L59 34 L56 42 Z" />
	{:else if id === 'off-by-one'}
		<!-- a gremlin standing in the gap where a fence post should be, holding up one finger -->
		<rect class="wood" x="2" y="52" width="92" height="7" rx="2" />
		<path class="wood" d="M5 90 L5 40 L11 33 L17 40 L17 90 Z M79 90 L79 40 L85 33 L91 40 L91 90 Z" />
		<path class="post-ghost" d="M20 90 L20 40 L26 33 L32 40 L32 90" />
		<path class="c" d="M36 90 C32 76 34 60 48 58 C62 60 66 76 62 90 Z" />
		<path class="c-shade" d="M38 88 C36 78 37 68 42 63 C40 72 42 82 48 88 Z" />
		<path class="c ear" d="M36 38 L10 22 L32 50 Z M62 38 L88 22 L66 50 Z" />
		<path class="ear-in" d="M33 40 L19 30 L31 46 Z M65 40 L79 30 L67 46 Z" />
		<circle class="c" cx="49" cy="42" r="17" />
		{@render eye(42, 40, 6.2, 1.4, 0.5)}
		{@render eye(57, 40, 6.2, 1.4, 0.5)}
		<path class="brow" d="M35 31 L46 34 M64 30 L53 34" />
		<path class="mouth" d="M41 50 C45 56 53 56 58 50 Z" />
		<path class="tooth" d="M52 51 L54 55 L55.5 51 Z" />
		<path class="c limb" d="M60 70 C66 66 70 60 70 52" />
		<path class="c finger" d="M70 52 L70 42" />
		<path class="feet" d="M38 90 L46 90 M52 90 L60 90" />
	{:else if id === 'stack-depth'}
		<!-- a kraken whose tentacles are stacks of frames, one reaching off the page -->
		{#each TENTACLES as d}<path class="tube-ink" d={d} />{/each}
		{#each TENTACLES as d}<path class="tube-core" d={d} />{/each}
		{#each TENTACLES as d}<path class="tube-tick" d={d} />{/each}
		<path class="c" d="M18 46 C14 22 30 6 48 6 C66 6 82 22 78 46 C70 54 26 54 18 46 Z" />
		<path class="c-shade" d="M22 44 C18 30 24 18 34 12 C28 24 28 36 34 48 Z" />
		<circle class="spot" cx="62" cy="16" r="3" />
		<circle class="spot" cx="70" cy="26" r="2" />
		<circle class="spot" cx="30" cy="20" r="2.2" />
		{@render eye(38, 32, 7, 1, 1.5)}
		{@render eye(58, 32, 7, -1, 1.5)}
		<path class="brow" d="M29 22 L43 26 M67 22 L53 26" />
		<path class="mouth" d="M42 43 C45 47 51 47 54 43 Z" />
	{:else if id === 'tie'}
		<!-- an imp balancing a perfectly level seesaw with two identical weights: who goes first? -->
		<path class="metal" d="M48 74 L38 90 L58 90 Z" />
		<rect class="wood" x="4" y="70" width="88" height="6" rx="3" />
		<circle class="twin" cx="14" cy="62" r="8" />
		<circle class="twin" cx="82" cy="62" r="8" />
		<path class="c tail" d="M62 60 C76 58 80 46 74 38" />
		<path class="c" d="M70 40 L76 30 L80 42 Z" />
		<path class="c" d="M32 22 L28 6 L42 16 Z M64 22 L68 6 L54 16 Z" />
		<path class="c" d="M30 68 C24 52 28 24 48 22 C68 24 72 52 66 68 Z" />
		<path class="c-shade" d="M32 66 C28 54 30 38 36 30 C34 44 36 56 44 66 Z" />
		{@render eye(40, 40, 6.4, -2.2, 0.5)}
		{@render eye(56, 40, 6.4, 2.2, 0.5)}
		<path class="brow" d="M32 31 L44 34 M64 31 L52 34" />
		<path class="mouth" d="M40 51 C44 57 52 57 56 51 Z" />
		<path class="tooth" d="M43 52 L45 56 L47 52 Z M53 52 L51 56 L49 52 Z" />
	{:else if id === 'lazy'}
		<!-- a sloth asleep on its branch, the sticky note (the lazy tag) never delivered -->
		<path class="branch" d="M2 14 C30 8 60 18 94 10" />
		<path class="leaf" d="M80 12 C84 2 92 2 94 6 C90 12 86 14 80 12 Z" />
		<path class="c limb" d="M34 14 C32 24 34 32 36 40 M62 14 C64 24 62 32 60 40" />
		<path class="claw" d="M30 12 L32 17 M35 11 L35 17 M66 12 L64 17 M61 11 L61 17" />
		<ellipse class="c" cx="48" cy="64" rx="25" ry="26" />
		<path class="c-shade" d="M26 70 C26 84 38 92 50 90 C40 86 32 78 30 64 Z" />
		<ellipse class="face" cx="48" cy="44" rx="18" ry="14" />
		<path class="mask" d="M32 44 C34 38 42 38 45 44 C42 48 36 49 32 44 Z M64 44 C62 38 54 38 51 44 C54 48 60 49 64 44 Z" />
		<path class="slid" d="M35 43 C37 46 41 46 43 43 M53 43 C55 46 59 46 61 43" />
		<ellipse class="nose" cx="48" cy="49" rx="3.4" ry="2.4" />
		<path class="smile" d="M44 53 C46 55 50 55 52 53" />
		<g transform="rotate(-9 48 72)">
			<rect class="note" x="38" y="62" width="20" height="20" rx="1.5" />
			<path class="note-fold" d="M52 82 L58 76 L58 82 Z" />
			<path class="note-line" d="M42 68 L54 68 M42 73 L51 73" />
		</g>
		<g class="detail"><path class="zz" d="M74 30 L80 30 L74 36 L80 36" /></g>
	{:else if id === 'leftover'}
		<!-- a leech carrying yesterday's array on its back -->
		<path class="tube-ink fat" d={LEECH} />
		<path class="tube-core fat" d={LEECH} />
		<path class="tube-tick fat" d={LEECH} />
		<g transform="rotate(-8 36 46)">
			<path class="strap" d="M24 56 L30 64 M48 54 L44 64" />
			<rect class="cell" x="18" y="38" width="12" height="12" rx="2" />
			<rect class="cell" x="30" y="38" width="12" height="12" rx="2" />
			<rect class="cell" x="42" y="38" width="12" height="12" rx="2" />
			<rect class="cell old" x="24" y="27" width="12" height="11" rx="2" />
		</g>
		<circle class="c" cx="78" cy="58" r="13" />
		<circle class="sucker" cx="88" cy="64" r="5.5" />
		<circle class="tooth-dot" cx="88" cy="60" r="1" /><circle class="tooth-dot" cx="91.5" cy="62.5" r="1" /><circle class="tooth-dot" cx="84.5" cy="62.5" r="1" /><circle class="tooth-dot" cx="88" cy="68" r="1" />
		{@render eye(73, 51, 4.8, 1.2, 0.6)}
		{@render eye(84, 49, 4.2, 1.2, 0.6)}
		<path class="brow" d="M67 44 L76 46 M89 42 L82 45" />
	{:else if id === 'neg-mod'}
		<!-- a treasure chest with teeth: it should hold 0..m-1, it offers a negative coin -->
		<path class="c" d="M14 50 L82 50 L80 88 L16 88 Z" />
		<path class="c-shade" d="M16 80 L80 80 L80 88 L16 88 Z" />
		<path class="band" d="M14 50 L82 50 M30 50 L30 88 M66 50 L66 88" />
		<path class="inside" d="M18 50 C20 40 76 40 78 50 Z" />
		<path class="teeth" d="M18 50 L22 44 L26 50 L30 44 L34 50 M62 50 L66 44 L70 50 L74 44 L78 50" />
		<path class="c" d="M12 36 C12 14 84 14 84 36 L84 42 L12 42 Z" transform="rotate(-10 12 42)" />
		<g transform="rotate(-10 12 42)">
			<path class="band" d="M12 42 L84 42 M30 20 L30 42 M66 20 L66 42" />
			<path class="teeth down" d="M16 42 L20 48 L24 42 L28 48 L32 42 M62 42 L66 48 L70 42 L74 48 L78 42" />
			{@render eye(40, 30, 5.6, 0.8, 0.8)}
			{@render eye(56, 30, 5.6, 0.8, 0.8)}
			<path class="brow" d="M32 22 L44 25 M64 22 L52 25" />
		</g>
		<path class="tongue" d="M38 48 C36 62 40 74 48 74 C56 74 60 62 58 48 Z" />
		<path class="tongue-line" d="M48 52 L48 60" />
		<circle class="coin" cx="48" cy="68" r="8" />
		<path class="coin-mark" d="M44 68 L52 68" />
	{:else if id === 'fake-prime'}
		<!-- a blob whose belly shows a 2 x 2 grid of dots (composite!), in a mask and a fake moustache -->
		<path class="c" d="M18 86 C10 70 10 34 22 22 C34 10 62 10 74 22 C86 34 86 70 78 86 Z" />
		<path class="c-shade" d="M20 84 C14 70 14 46 20 34 C20 52 24 72 34 86 Z" />
		<circle class="dot" cx="40" cy="64" r="4" /><circle class="dot" cx="56" cy="64" r="4" />
		<circle class="dot" cx="40" cy="78" r="4" /><circle class="dot" cx="56" cy="78" r="4" />
		<path class="maskband" d="M14 36 C30 28 66 28 82 36 C82 44 72 48 64 46 C58 44 54 40 48 40 C42 40 38 44 32 46 C24 48 14 44 14 36 Z" />
		{@render eye(34, 38, 5.2, 2, 0)}
		{@render eye(62, 38, 5.2, 2, 0)}
		<path class="tie-end" d="M82 36 L92 30 L90 40 Z" />
		<path class="stache" d="M48 50 C44 46 36 46 32 52 C38 52 42 54 48 52 C54 54 58 52 64 52 C60 46 52 46 48 50 Z" />
		<path class="smile" d="M43 57 C46 59 50 59 53 57" />
	{:else if id === 'float'}
		<!-- a fog cloud that cannot tell whether the point is on the line -->
		<path class="axis" d="M6 86 L90 86" />
		<circle class="pt" cx="62" cy="82.5" r="3.4" />
		<path class="wisp" d="M54 66 C58 72 56 76 60 79" />
		<path class="c fog" d="M16 58 C6 56 6 42 16 40 C14 26 30 20 38 26 C42 14 62 14 66 26 C76 20 90 30 84 42 C94 46 90 60 80 60 C76 68 66 66 62 62 C58 68 48 68 44 62 C38 68 26 68 22 60 C20 60 18 59 16 58 Z" />
		<path class="c-shade" d="M18 56 C12 52 12 46 18 44 C18 50 22 54 30 56 Z" />
		<path class="lid" d="M33 41 C36 38 41 38 44 41 M52 41 C55 38 60 38 63 41" />
		<circle class="pupil" cx="38.5" cy="43" r="2.4" />
		<circle class="pupil" cx="57.5" cy="43" r="2.4" />
		<path class="smile" d="M40 52 C43 50 45 54 48 52 C51 50 53 54 56 52" />
		<g class="detail"><path class="wisp" d="M86 18 C90 20 90 24 86 26 M8 22 C4 24 4 28 8 30" /></g>
	{:else if id === 'identity'}
		<!-- a ghost shaped like a zero: it is "nothing", but it still shows up in your answer -->
		<path
			class="c ghost"
			fill-rule="evenodd"
			d="M18 86 L18 40 C18 18 32 6 48 6 C64 6 78 18 78 40 L78 86 L71 80 L63 86 L56 80 L48 86 L40 80 L33 86 L25 80 Z M48 46 C40 46 37 54 37 62 C37 70 40 76 48 76 C56 76 59 70 59 62 C59 54 56 46 48 46 Z"
		/>
		<path class="c-shade" d="M22 80 L22 44 C22 30 28 20 36 14 C30 24 28 36 30 52 L30 80 Z" />
		<path class="c arm" d="M18 50 C10 48 6 42 6 36 M78 50 C86 48 90 42 90 36" />
		{@render eye(40, 28, 5.4, 0, 1)}
		{@render eye(56, 28, 5.4, 0, 1)}
		<ellipse class="mouth" cx="48" cy="39" rx="3.2" ry="3.6" />
		<ellipse class="blush" cx="31" cy="36" rx="3.6" ry="2" />
		<ellipse class="blush" cx="65" cy="36" rx="3.6" ry="2" />
	{:else if id === 'order'}
		<!-- a caterpillar marching left while the arrow says right -->
		<path class="arrow" d="M12 90 L80 90 M72 84 L80 90 L72 96" />
		<path class="leg" d="M30 74 L28 80 M44 76 L44 82 M58 74 L60 80 M72 70 L74 76" />
		<circle class="c" cx="72" cy="62" r="11" />
		<circle class="c" cx="58" cy="66" r="12" />
		<circle class="c" cx="44" cy="66" r="12" />
		<circle class="c" cx="30" cy="62" r="12" />
		<circle class="spot2" cx="72" cy="58" r="3" /><circle class="spot2" cx="58" cy="61" r="3" /><circle class="spot2" cx="44" cy="61" r="3" />
		<path class="antenna" d="M14 34 C10 26 8 22 6 18 M22 32 C22 24 24 20 26 16" />
		<circle class="knob" cx="6" cy="18" r="2.6" /><circle class="knob" cx="26" cy="16" r="2.6" />
		<circle class="c head" cx="18" cy="48" r="15" />
		{@render eye(12, 45, 5, -1.6, 0)}
		{@render eye(24, 45, 5, -1.6, 0)}
		<path class="brow" d="M6 37 L15 40 M30 37 L21 40" />
		<path class="mouth" d="M12 54 C15 58 21 58 24 54 Z" />
		<path class="tooth" d="M14 55 L15.5 58 L17 55 Z" />
	{:else if id === 'max-heap'}
		<!-- a bat hanging upside down above a heap whose biggest ball is on top -->
		<path class="bar" d="M8 6 L88 6" />
		<path class="claw" d="M42 6 L42 13 M54 6 L54 13" />
		<g>
			<path class="c wing-b" d="M38 24 C26 14 12 18 6 30 C14 30 18 36 18 42 C24 38 32 40 36 46 Z" />
			<path class="c wing-b" d="M58 24 C70 14 84 18 90 30 C82 30 78 36 78 42 C72 38 64 40 60 46 Z" />
			<path class="c" d="M48 12 C62 12 64 28 62 38 C60 50 54 56 48 56 C42 56 36 50 34 38 C32 28 34 12 48 12 Z" />
			<path class="c-shade" d="M36 30 C36 22 40 16 46 14 C42 22 42 34 46 44 C40 42 36 38 36 30 Z" />
			<path class="c" d="M40 54 L36 64 L46 58 Z M56 54 L60 64 L50 58 Z" />
			<!-- upside-down face: mouth above the eyes -->
			<path class="mouth" d="M43 30 C45 26 51 26 53 30 Z" />
			<path class="tooth" d="M45 29.5 L46 33 L47.5 29.5 Z M51 29.5 L50 33 L48.5 29.5 Z" />
			{@render eye(41.5, 40, 5.8, 0, -1)}
			{@render eye(54.5, 40, 5.8, 0, -1)}
			<path class="brow" d="M36 47 L45 45 M60 47 L51 45" />
		</g>
		<circle class="heap-b" cx="48" cy="74" r="10" />
		<circle class="heap-s" cx="36" cy="89" r="5.5" />
		<circle class="heap-s" cx="60" cy="89" r="5.5" />
	{:else if id === 'slow-io'}
		<!-- a snail that stops to flush after every line, leaving a trail of return marks -->
		<g class="trail">
			<path d="M10 64 L10 70 L4 70 M2 68 L4 70 L2 72" />
			<path d="M24 64 L24 70 L18 70 M16 68 L18 70 L16 72" />
		</g>
		<path class="ground" d="M2 84 L94 84" />
		<path class="foot" d="M28 84 C26 76 34 72 44 72 L76 72 C84 68 88 56 86 46 C92 48 94 60 92 70 C90 80 84 84 76 84 Z" />
		<path class="stalk" d="M80 50 L76 32 M88 50 L92 32" />
		<circle class="sclera" cx="76" cy="30" r="5" /><circle class="pupil" cx="77" cy="30.5" r="2.6" />
		<circle class="sclera" cx="92" cy="30" r="5" /><circle class="pupil" cx="93" cy="30.5" r="2.6" />
		<path class="brow" d="M71 22 L79 24 M97 22 L89 24" />
		<path class="smile" d="M84 58 C86 61 90 61 91 58" />
		<circle class="c" cx="50" cy="52" r="22" />
		<path class="c-shade" d="M30 60 C32 70 42 76 54 74 C44 70 36 64 34 52 Z" />
		<path class="spiral" d="M50 52 m0 0 a3 3 0 1 1 3 3 a7 7 0 1 1 -7 -7 a11 11 0 1 1 11 11 a15 15 0 1 1 -15 -15" />
	{:else if id === 'restart'}
		<!-- a goldfish that forgets the matched prefix and starts over: a restart arrow loops above it -->
		<path class="loop" d="M30 22 A14 10 0 1 1 46 32" />
		<path class="loop-head" d="M26 16 L30 23 L36 18" />
		<path class="c" d="M16 54 C4 44 4 40 6 32 C14 38 20 44 26 50 C20 56 14 62 6 70 C4 62 6 58 16 54 Z" />
		<path class="c" d="M24 54 C28 38 46 30 62 32 C80 34 90 46 90 54 C90 64 78 74 62 76 C44 78 28 70 24 54 Z" />
		<path class="c-shade" d="M28 62 C36 72 50 76 62 74 C50 72 40 66 34 56 Z" />
		<path class="fin" d="M50 33 C50 24 60 22 66 28 C62 30 58 32 56 34 Z" />
		<path class="fin" d="M52 74 C52 82 60 84 64 78 Z" />
		<path class="scale" d="M40 50 C44 54 44 58 40 62 M48 48 C52 52 52 58 48 64" />
		{@render eye(72, 48, 7.4, 1.4, 0.6)}
		<path class="brow" d="M64 38 L76 40" />
		<path class="mouth" d="M84 60 C86 63 89 63 90 60 Z" />
		<circle class="bubble" cx="92" cy="36" r="2.4" />
		<circle class="bubble" cx="88" cy="24" r="3.4" />
	{:else if id === 'one-way'}
		<!-- an arrow that walks a -> b only; the way back b -> a is a dashed ghost it never stored -->
		<path class="post-ghost" d="M74 14 L24 14" />
		<path class="post-ghost" d="M31 8 L23 14 L31 20" />
		<circle class="node" cx="12" cy="14" r="7" />
		<circle class="node" cx="84" cy="14" r="7" />
		<path class="feather" d="M20 38 L6 30 L12 50 Z M20 70 L6 78 L12 58 Z" />
		<path class="c" d="M16 38 L54 38 L54 24 L88 54 L54 84 L54 70 L16 70 Z" />
		<path class="c-shade" d="M18 68 L52 68 L52 64 C38 64 26 60 18 52 Z" />
		{@render eye(30, 50, 6.2, 1.8, 0)}
		{@render eye(46, 50, 6.2, 1.8, 0)}
		<path class="brow" d="M23 41 L35 43 M53 40 L41 43" />
		<path class="mouth" d="M32 59 C36 64 44 64 49 58 Z" />
	{:else if id === 'parent'}
		<!-- a boomerang that flies off and comes straight back to the vertex it came from -->
		<g class="detail"><path class="trip" d="M92 46 C96 70 80 88 60 86" /></g>
		<path class="trip-head" d="M66 80 L58 86 L66 92" />
		<circle class="node" cx="50" cy="86" r="6" />
		<path class="c" d="M14 34 C20 18 36 12 50 16 L86 30 C92 32 92 42 86 42 L50 36 C42 34 36 40 36 48 L40 84 C40 90 30 92 28 86 L16 50 C14 44 13 38 14 34 Z" />
		<path class="c-shade" d="M18 50 L28 82 C30 86 34 86 36 84 L26 54 C22 46 20 40 22 32 C17 38 16 44 18 50 Z" />
		<path class="stripe" d="M62 22 L60 37 M74 27 L72 40 M18 60 L34 58 M22 72 L37 70" />
		{@render eye(26, 33, 5.4, -1, 1.4)}
		{@render eye(39, 26, 5.4, -1, 1.4)}
		<path class="brow" d="M20 25 L28 26 M34 18 L42 18" />
		<path class="mouth" d="M24 41 C27 45 32 45 34 40 Z" />
	{:else if id === 'uncapped'}
		<!-- a little creature in front of a mirror whose copy is bigger than the frame: it pokes out past the edge -->
		<path class="frame-leg" d="M58 84 L53 93 M78 84 L83 93" />
		<ellipse class="frame" cx="68" cy="54" rx="25" ry="33" />
		<ellipse class="mirror-glass" cx="68" cy="54" rx="19.5" ry="27.5" />
		<path class="glint" d="M83 70 L86.5 62 M80 79 L83 73" />
		<path class="c reflect" d="M57 84 C54 62 55 14 68 7 C81 14 82 62 79 84 Z" />
		<ellipse class="frame-ring" cx="68" cy="54" rx="22" ry="30.5" />
		{@render eye(62.5, 30, 5, -1.4, 0.4)}
		{@render eye(73.5, 30, 5, -1.4, 0.4)}
		<path class="brow" d="M56 22 L65 24 M80 22 L71 24" />
		<path class="mouth" d="M61 42 C64 48 72 48 75 42 Z" />
		<g class="detail"><path class="pop" d="M53 11 L48 6 M83 11 L88 6 M68 0 L68 -4" /></g>
		<path class="c" d="M6 90 C2 72 6 50 24 48 C42 50 46 72 42 90 Z" />
		<path class="c-shade" d="M8 88 C6 76 8 62 14 56 C12 68 14 80 22 88 Z" />
		{@render eye(20, 62, 5, 1.8, 0)}
		{@render eye(32, 62, 5, 1.8, 0)}
		<path class="brow" d="M14 54 L23 56 M38 54 L29 56" />
		<path class="smile" d="M21 74 C24 76 28 76 31 74" />
	{/if}
</svg>

<style>
	.cp-bug {
		--_ink: var(--duck-ink, #3b2a1a);
		--_sw: 2.7;
		--_shade: color-mix(in srgb, var(--c) 74%, #3b2a1a);
		display: inline-block;
		vertical-align: middle;
		overflow: visible;
		flex: none;
	}
	.is-small {
		--_sw: 3.6;
	}
	.is-small .detail {
		display: none;
	}
	path,
	circle,
	ellipse,
	rect {
		stroke: var(--_ink);
		stroke-width: var(--_sw);
		stroke-linecap: round;
		stroke-linejoin: round;
		fill: none;
	}
	.c {
		fill: var(--c);
	}
	.c-shade {
		fill: var(--_shade);
		stroke: none;
		opacity: 0.55;
	}
	.sclera {
		fill: #fff;
	}
	.pupil {
		fill: var(--_ink);
		stroke: none;
	}
	.spark {
		fill: #fff;
		stroke: none;
	}
	.brow {
		stroke-width: calc(var(--_sw) * 1.05);
	}
	.mouth {
		fill: #6b2235;
	}
	.tooth {
		fill: #fff;
		stroke-width: calc(var(--_sw) * 0.55);
	}
	.smile,
	.lid {
		stroke-width: calc(var(--_sw) * 0.85);
	}
	/* overflow */
	.jarlid {
		fill: #e9f4ff;
	}
	.glass {
		fill: #cfe8ff;
		fill-opacity: 0.45;
	}
	.glint {
		stroke: #fff;
		stroke-opacity: 0.85;
	}
	.rim {
		fill: #e9f4ff;
	}
	.horn {
		fill: #fff3d6;
	}
	.pop {
		stroke: var(--bug-float, var(--sl-color-gray-2, #6b7280));
	}
	/* off-by-one */
	.wood {
		fill: #d2a66e;
	}
	.post-ghost {
		stroke: var(--bug-float, var(--sl-color-gray-3, #8b93a3));
		stroke-dasharray: 3 4;
	}
	.ear-in {
		fill: #ff9fb3;
		stroke: none;
	}
	.limb {
		fill: none;
		stroke: var(--c);
		stroke-width: 7;
	}
	.finger {
		fill: none;
		stroke: var(--c);
		stroke-width: 5;
	}
	.feet {
		stroke-width: calc(var(--_sw) * 1.6);
	}
	/* tubes (tentacles, leech): an ink stroke, a colored core, then frame ticks across */
	.tube-ink {
		stroke-width: 15;
	}
	.tube-core {
		stroke: var(--c);
		stroke-width: 9.6;
	}
	.tube-tick {
		stroke-width: 9.6;
		stroke-dasharray: 1.6 6.4;
		stroke-linecap: butt;
		opacity: 0.55;
	}
	.fat.tube-ink {
		stroke-width: 22;
	}
	.fat.tube-core,
	.fat.tube-tick {
		stroke-width: 16.6;
	}
	.is-small .tube-tick {
		display: none;
	}
	.spot {
		fill: color-mix(in srgb, var(--c) 60%, #fff);
		stroke: none;
	}
	/* tie */
	.metal {
		fill: #9aa6bd;
	}
	.twin {
		fill: #6f9fe8;
	}
	.tail {
		fill: none;
		stroke: var(--c);
		stroke-width: 4;
	}
	/* lazy */
	.branch {
		stroke: #7a5236;
		stroke-width: 6;
	}
	.leaf {
		fill: #7cc36b;
	}
	.claw {
		stroke-width: calc(var(--_sw) * 0.8);
	}
	.face {
		fill: #efdcbc;
	}
	.mask {
		fill: #6e4f36;
		stroke: none;
	}
	.slid {
		stroke: #fff;
		stroke-width: calc(var(--_sw) * 0.85);
	}
	.nose {
		fill: var(--_ink);
		stroke: none;
	}
	.note {
		fill: #ffe066;
	}
	.note-fold {
		fill: #e8c440;
		stroke-width: calc(var(--_sw) * 0.6);
	}
	.note-line {
		stroke-width: calc(var(--_sw) * 0.6);
		opacity: 0.6;
	}
	.zz {
		stroke: #6f9fe8;
	}
	/* leftover */

	.strap {
		stroke-width: calc(var(--_sw) * 0.9);
	}
	.cell {
		fill: #e6ecf7;
	}
	.cell.old {
		fill: #f2b84b;
	}
	.sucker {
		fill: #6b2235;
	}
	.tooth-dot {
		fill: #fff;
		stroke: none;
	}
	/* neg-mod */
	.band {
		stroke: #f2c14e;
		stroke-width: calc(var(--_sw) * 1.4);
	}
	.inside {
		fill: #2a1712;
	}
	.tongue {
		fill: #ff7d8f;
	}
	.tongue-line {
		stroke-width: calc(var(--_sw) * 0.6);
		opacity: 0.5;
	}
	.coin {
		fill: #f2c14e;
	}
	.coin-mark {
		stroke-width: calc(var(--_sw) * 1.1);
	}
	.teeth {
		fill: #fff;
		stroke-width: calc(var(--_sw) * 0.7);
	}
	.lock {
		fill: #f2c14e;
	}
	/* fake-prime */
	.dot {
		fill: #fff;
		stroke: none;
	}
	.maskband,
	.tie-end {
		fill: #3a2f57;
	}
	.stache {
		fill: #3b2a1a;
	}
	/* float */
	.axis {
		stroke: var(--bug-float, var(--sl-color-gray-2, #6b7280));
	}
	.pt {
		fill: var(--cp-mark-bad, #e5534b);
	}
	.wisp {
		stroke: var(--bug-float, var(--sl-color-gray-3, #8b93a3));
		stroke-dasharray: 2 4;
	}
	.fog {
		stroke-dasharray: 9 3;
	}
	/* identity */
	.ghost {
		fill-opacity: 0.95;
	}
	.arm {
		fill: none;
		stroke: var(--c);
		stroke-width: 6;
	}
	.blush {
		fill: #ff9fb3;
		stroke: none;
		opacity: 0.8;
	}
	/* order */
	.arrow {
		stroke: var(--cp-mark-done, #3fb27f);
		stroke-dasharray: 5 4;
	}
	.leg {
		stroke-width: calc(var(--_sw) * 1.2);
	}
	.spot2 {
		fill: color-mix(in srgb, var(--c) 55%, #fff);
		stroke: none;
	}
	.antenna {
		stroke-width: calc(var(--_sw) * 0.9);
	}
	.knob {
		fill: #ef7d45;
	}
	/* max-heap */
	.bar {
		stroke: #7a5236;
		stroke-width: 5;
	}
	.heap-b {
		fill: var(--cp-mark-bad, #e5534b);
	}
	.heap-s {
		fill: #f2b84b;
	}
	/* slow-io */
	.trail path {
		stroke: var(--bug-float, var(--sl-color-gray-3, #8b93a3));
		stroke-width: calc(var(--_sw) * 0.8);
	}
	.ground {
		stroke: var(--bug-float, var(--sl-color-gray-4, #a0a8b8));
		stroke-width: calc(var(--_sw) * 0.6);
	}
	.foot {
		fill: #f3d7a0;
	}
	.stalk {
		stroke: #d9b878;
		stroke-width: 4;
	}
	.spiral {
		stroke-width: calc(var(--_sw) * 0.9);
	}
	/* restart */
	.loop,
	.loop-head {
		stroke: var(--bug-float, var(--sl-color-gray-2, #6b7280));
	}
	.fin {
		fill: color-mix(in srgb, var(--c) 70%, #fff);
	}
	.scale {
		stroke-width: calc(var(--_sw) * 0.7);
		opacity: 0.6;
	}
	.bubble {
		fill: #dff1ff;
		stroke-width: calc(var(--_sw) * 0.7);
	}
	/* one-way, parent */
	.node {
		fill: #e6ecf7;
	}
	.feather {
		fill: color-mix(in srgb, var(--c) 55%, #fff);
	}
	.trip,
	.trip-head {
		stroke: var(--bug-float, var(--sl-color-gray-2, #6b7280));
	}
	.trip {
		stroke-dasharray: 5 4;
	}
	.stripe {
		stroke: color-mix(in srgb, var(--c) 45%, #fff);
		stroke-width: calc(var(--_sw) * 1.1);
	}
	/* uncapped */
	.frame {
		fill: #d9a441;
	}
	.mirror-glass {
		fill: #bfe3f7;
	}
	.reflect {
		fill: color-mix(in srgb, var(--c) 72%, #fff);
	}
	.frame-ring {
		stroke: #d9a441;
		stroke-width: 4.4;
	}
	.frame-leg {
		stroke: #b8862c;
		stroke-width: 4;
	}
</style>
