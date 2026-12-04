<script lang="ts">
	/**
	 * Đức / Duck, the rubber-duck mascot, as one SVG. Pure drawing: no text inside the art, colors from CSS custom
	 * properties (--duck-*), so it themes and translates. Static: renders with no client JS in Astro or in a
	 * Svelte island. Decorative by default (`decorative`), otherwise labelled with the pose description.
	 */
	import { POSE_LABEL, isPose, type Lang, type Pose } from './duck';

	interface Props {
		pose?: Pose;
		/** Width and height in px (the art is square). Readable from 32 to 200. */
		size?: number;
		lang?: Lang;
		/** Face left instead of right. */
		flip?: boolean;
		/** Hide from assistive tech (when the text next to it already says everything). */
		decorative?: boolean;
		/** Extra class names, e.g. `fun-only`. */
		class?: string;
	}

	let { pose = 'neutral', size = 96, lang = 'en', flip = false, decorative = false, class: klass = '' }: Props = $props();

	const p: Pose = $derived(isPose(pose) ? pose : 'neutral');
	const label = $derived(POSE_LABEL[p][lang] ?? POSE_LABEL[p].en);
	const small = $derived(size < 56);
	const uid = `dk${Math.random().toString(36).slice(2, 8)}`;

	// Which part variant each pose uses.
	type Wing = 'rest' | 'raise' | 'wave' | 'chin' | 'point' | 'up' | 'palm' | 'hold' | 'lens' | 'none';
	type Eyes = 'open' | 'happy' | 'closed' | 'wide' | 'up' | 'down' | 'worried' | 'strain' | 'swirl' | 'side';
	type Beak = 'closed' | 'smile' | 'o' | 'wavy' | 'flat';
	const look: Record<Pose, { wing: Wing; eyes: Eyes; beak: Beak; tilt?: number }> = {
		neutral: { wing: 'rest', eyes: 'open', beak: 'closed' },
		hello: { wing: 'wave', eyes: 'happy', beak: 'smile' },
		thinking: { wing: 'chin', eyes: 'up', beak: 'closed', tilt: -4 },
		eureka: { wing: 'raise', eyes: 'wide', beak: 'smile' },
		confused: { wing: 'rest', eyes: 'swirl', beak: 'wavy', tilt: -10 },
		explaining: { wing: 'point', eyes: 'side', beak: 'smile' },
		reading: { wing: 'hold', eyes: 'down', beak: 'closed' },
		coding: { wing: 'none', eyes: 'down', beak: 'closed' },
		detective: { wing: 'lens', eyes: 'open', beak: 'closed' },
		tle: { wing: 'rest', eyes: 'worried', beak: 'wavy' },
		ac: { wing: 'up', eyes: 'happy', beak: 'smile' },
		wa: { wing: 'palm', eyes: 'closed', beak: 'flat' },
		mle: { wing: 'rest', eyes: 'strain', beak: 'o' },
		sleeping: { wing: 'rest', eyes: 'closed', beak: 'closed', tilt: 6 },
		building: { wing: 'rest', eyes: 'open', beak: 'smile' },
	};
	const L = $derived(look[p]);

	const BODY =
		'M32 66 C25 62 18 54 19 45 C27 48 36 55 46 59 C62 55 88 56 99 66 C110 76 109 96 93 104 C79 111 47 111 33 104 C19 97 17 77 32 66 Z';
	const HEAD = { cx: 66, cy: 40, r: 26 };
	const EYE_N = { x: 63, y: 37 };
	const EYE_F = { x: 79, y: 35 };
</script>

<svg
	class={`cp-duck ${small ? 'is-small' : ''} ${klass}`}
	width={size}
	height={size}
	viewBox="0 0 120 120"
	role={decorative ? undefined : 'img'}
	aria-hidden={decorative ? 'true' : undefined}
	aria-label={decorative ? undefined : label}
	data-pose={p}
>
	{#if !decorative}<title>{label}</title>{/if}
	<defs>
		<clipPath id={`${uid}b`}><path d={BODY} /></clipPath>
		<clipPath id={`${uid}h`}><circle cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} /></clipPath>
	</defs>
	<g transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
		<ellipse class="shadow" cx="62" cy="113" rx="38" ry="4.5" />

		<!-- far wing (behind the head): only when both wings go up -->

		<!-- body: shade, then the lit part offset up, then the outline -->
		<path class="body-shade" d={BODY} />
		<g clip-path={`url(#${uid}b)`}><path class="body" d={BODY} transform="translate(4 -6)" /></g>
		<path class="ink" d={BODY} />
		{#if !small}<path class="line soft" d="M24 52 C27 56 31 60 36 62" />{/if}

		<!-- props that sit behind the near wing -->
		{#if p === 'reading'}
			<g class="prop">
				<path class="book-b" d="M50 80 L74 86 L98 78 L98 100 L74 108 L50 102 Z" />
				<path class="page" d="M52 78 C60 76 68 78 74 83 L74 104 C68 99 60 98 52 100 Z" />
				<path class="page" d="M96 76 C88 74 80 77 74 83 L74 104 C80 99 88 97 96 98 Z" />
				{#if !small}<path class="line soft" d="M57 84 L69 86 M57 89 L69 91 M79 86 L91 83 M79 91 L91 88" />{/if}
			</g>
		{/if}
		{#if p === 'coding'}
			<g class="prop">
				<path class="laptop" d="M44 78 L92 70 L98 100 L50 108 Z" />
				<path class="laptop-base" d="M50 108 L98 100 L108 104 L58 113 Z" />
				<circle class="sticker" cx="70" cy="90" r="5" /><path class="sticker-beak" d="M74 89 L79 89.5 L74 92 Z" />
			</g>
		{/if}

		<!-- near wing -->
		{#if L.wing === 'rest'}
			<path class="wing" d="M82 81 C81 92 68 97 57 94 C47 91 41 82 38 70 C48 71 60 72 70 75 C77 77 82 78 82 81 Z" />
			{#if !small}<path class="line" d="M46 80 C50 82 54 82 57 80 M52 87 C57 89 62 89 66 86" />{/if}
		{:else if L.wing === 'wave'}
			<path class="wing" d="M46 82 C36 72 28 58 24 40 C36 38 50 50 58 64 C63 73 55 87 46 82 Z" />
			{#if !small}<path class="line" d="M34 52 C37 56 40 58 44 59 M38 62 C41 66 45 68 49 68" /><path class="motion float" d="M14 32 C10 38 10 46 13 52 M20 22 C15 26 13 31 13 36" />{/if}
		{:else if L.wing === 'chin'}
			<path class="wing" d="M46 86 C48 72 62 60 80 55 C89 53 92 60 88 66 C82 75 70 86 58 90 C51 92 46 91 46 86 Z" />
			{#if !small}<path class="line" d="M58 80 C64 78 70 74 74 70" />{/if}
		{:else if L.wing === 'point'}
			<path class="wing" d="M54 80 C68 70 90 62 112 60 C114 66 104 76 88 83 C76 88 62 92 56 88 C52 86 52 82 54 80 Z" />
			{#if !small}<path class="line" d="M70 82 C80 78 90 73 98 68" />{/if}
		{:else if L.wing === 'up' || L.wing === 'raise'}
			<path class="wing" d="M46 82 C36 72 28 58 24 40 C36 38 50 50 58 64 C63 73 55 87 46 82 Z" />
			{#if !small}<path class="line" d="M34 52 C37 56 40 58 44 59 M38 62 C41 66 45 68 49 68" />{/if}
		{:else if L.wing === 'hold'}
			<path class="wing" d="M38 92 C38 82 46 78 54 82 C58 86 56 94 50 98 C44 100 38 98 38 92 Z" />
		
		{:else if L.wing === 'lens'}
			<path class="wing" d="M46 86 C48 74 62 66 78 64 C86 63 90 68 86 74 C80 82 68 88 58 90 C51 92 46 91 46 86 Z" />
			{#if !small}<path class="line" d="M56 84 C62 82 68 79 72 75" />{/if}
		{:else if L.wing === 'palm'}
			<!-- drawn after the head (see below) -->
		{/if}

		<!-- head -->
		<g transform={L.tilt ? `rotate(${L.tilt} 66 52)` : undefined}>
			<circle class="body-shade" cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} />
			<g clip-path={`url(#${uid}h)`}><circle class="body" cx={HEAD.cx + 3} cy={HEAD.cy - 4} r={HEAD.r} /></g>
			<circle class="ink" cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} />
			{#if !small}
				<ellipse class="shine" cx="55" cy="25" rx="6" ry="3.2" transform="rotate(-32 55 25)" />
				<path class="ink tuft" d="M62 15 C60 8 64 5 68 6 C66 9 67 12 70 15" />
			{/if}

			<!-- cheeks -->
			{#if L.eyes !== 'closed' || p === 'sleeping'}
				<ellipse class="cheek" cx="57" cy="48" rx="4.6" ry="2.8" />
			{/if}

			<!-- eyes -->
			{#if L.eyes === 'open' || L.eyes === 'up' || L.eyes === 'down' || L.eyes === 'side' || L.eyes === 'worried'}
				{@const dx = L.eyes === 'side' ? 1.6 : 0}
				{@const dy = L.eyes === 'up' ? -2 : L.eyes === 'down' ? 1.8 : 0}
				<ellipse class="eye" cx={EYE_N.x + dx} cy={EYE_N.y + dy} rx="3.6" ry="4.6" />
				<ellipse class="eye" cx={EYE_F.x + dx} cy={EYE_F.y + dy} rx="3.1" ry="4.2" />
				<circle class="spark" cx={EYE_N.x + dx + 1.2} cy={EYE_N.y + dy - 1.7} r="1.4" />
				<circle class="spark" cx={EYE_F.x + dx + 1} cy={EYE_F.y + dy - 1.5} r="1.2" />
				{#if L.eyes === 'worried'}
					<path class="ink brow" d="M57 27 C60 24 64 25 67 28" />
					<path class="ink brow" d="M75 26 C78 23 82 23 84 26" />
				{/if}
			{:else if L.eyes === 'wide'}
				<ellipse class="eye" cx={EYE_N.x} cy={EYE_N.y - 1} rx="4.4" ry="5.6" />
				<ellipse class="eye" cx={EYE_F.x} cy={EYE_F.y - 1} rx="3.8" ry="5.1" />
				<circle class="spark" cx={EYE_N.x + 1.4} cy={EYE_N.y - 3} r="1.8" />
				<circle class="spark" cx={EYE_N.x - 1.2} cy={EYE_N.y + 1.2} r="0.9" />
				<circle class="spark" cx={EYE_F.x + 1.2} cy={EYE_F.y - 3} r="1.5" />
				<circle class="spark" cx={EYE_F.x - 1} cy={EYE_F.y + 1} r="0.8" />
			{:else if L.eyes === 'happy'}
				<path class="ink lid" d="M59 39 C60 34 66 34 67 39" />
				<path class="ink lid" d="M76 37 C77 32 82 32 83 37" />
			{:else if L.eyes === 'closed'}
				<path class="ink lid" d="M59 36 C60 40 66 40 67 36" />
				<path class="ink lid" d="M76 34 C77 38 82 38 83 34" />
			{:else if L.eyes === 'strain'}
				<path class="ink lid" d="M59 33 L66 37 L59 41" />
				<path class="ink lid" d="M83 31 L77 35 L83 39" />
			{:else if L.eyes === 'swirl'}
				<path class="ink lid thin" d="M63 37 m-0.5 0 a1 1 0 1 1 1.6 0.8 a2.4 2.4 0 1 1 -3.4 -2.6 a3.8 3.8 0 1 1 1.2 6.6" />
				<ellipse class="eye" cx={EYE_F.x} cy={EYE_F.y} rx="3.1" ry="4.2" />
				<circle class="spark" cx={EYE_F.x + 1} cy={EYE_F.y - 1.5} r="1.2" />
				<path class="ink brow" d="M74 25 C77 23 81 23 84 25" />
			{/if}

			<!-- beak -->
			{#if L.beak === 'closed' || L.beak === 'flat'}
				<path class="beak-low" d="M84 46 C93 48 103 47 109 45 C107 52 97 55 87 53 C84 52 83 49 84 46 Z" />
				<path class="beak" d="M83 41 C91 35 104 37 110 44 C104 47 93 48 84 47 C82 45 82 43 83 41 Z" />
				{#if L.beak === 'flat' && !small}<path class="line" d="M90 50 L102 49" />{/if}
			{:else if L.beak === 'smile'}
				<path class="mouth" d="M84 46 C93 47 103 46 109 44 C107 54 97 60 88 58 C84 56 83 51 84 46 Z" />
				<ellipse class="tongue" cx="96" cy="54" rx="5" ry="2.6" />
				<path class="beak-low" d="M86 55 C94 57 101 55 107 51 C105 59 96 62 89 60 C86 59 85 57 86 55 Z" />
				<path class="beak" d="M83 41 C91 35 104 37 110 44 C104 47 93 48 84 47 C82 45 82 43 83 41 Z" />
			{:else if L.beak === 'o'}
				<path class="beak-low" d="M85 50 C92 52 100 52 106 50 C104 57 96 59 89 57 C86 56 84 53 85 50 Z" />
				<ellipse class="mouth" cx="96" cy="49" rx="4.2" ry="3" />
				<path class="beak" d="M83 40 C91 34 104 36 109 42 C104 45 93 46 84 46 C82 44 82 42 83 40 Z" />
			{:else if L.beak === 'wavy'}
				<path class="beak-low" d="M84 47 C92 50 102 49 108 46 C106 53 97 56 87 54 C84 53 83 50 84 47 Z" />
				<path class="mouth" d="M86 47 C92 48 100 48 107 45 C104 49 95 51 87 50 Z" />
				<path class="beak" d="M83 41 C91 35 104 37 110 44 C104 46 93 47 84 47 C82 45 82 43 83 41 Z" />
				{#if !small}<path class="line" d="M88 51 C91 49 93 53 96 51 C99 49 101 53 104 50" />{/if}
			{/if}

			<!-- head props -->
			{#if p === 'ac'}
				<g class="prop" transform="rotate(14 66 16)">
					<path class="hat-party" d="M54 18 L70 -10 L80 16 C72 20 62 21 54 18 Z" />
					<path class="hat-stripe" d="M60 8 L74 4 M57 14 L77 10" />
					<circle class="pom" cx="70" cy="-10" r="4" />
				</g>
			{:else if p === 'sleeping'}
				<g class="prop">
					<path class="cap" d="M42 28 C44 10 62 2 80 8 C92 12 100 22 104 34 C96 28 88 24 82 22 C70 18 54 20 42 28 Z" />
					<path class="cap-band" d="M40 30 C52 18 76 14 92 20 C93 24 92 26 90 27 C76 21 56 23 42 33 C40 33 39 31 40 30 Z" />
					<circle class="pom" cx="105" cy="36" r="4.5" />
				</g>
			{:else if p === 'building'}
				<g class="prop">
					<path class="hardhat" d="M42 26 C42 10 56 4 68 4 C82 4 92 12 92 26 Z" />
					<path class="hardhat-brim" d="M36 26 L100 24 C102 28 100 31 96 31 L38 32 C35 32 34 27 36 26 Z" />
					<path class="hardhat-rib" d="M66 5 L66 25" />
				</g>
			{:else if p === 'detective'}
				<g class="prop">
					<path class="deer" d="M42 26 C42 12 54 6 66 6 C80 6 90 14 90 26 Z" />
					<path class="deer-brim" d="M86 24 C94 23 100 25 101 28 C96 30 90 29 86 28 Z" />
					<path class="deer-brim" d="M46 24 C38 22 32 25 31 28 C37 30 43 29 46 28 Z" />
					<path class="line" d="M52 10 C58 16 60 22 60 26 M74 8 C74 16 72 22 70 26" />
					<path class="deer-bow" d="M64 6 C60 1 66 -2 66 4 C66 -2 72 1 68 6 Z" />
				</g>
			{:else if p === 'reading'}
				<g class="prop">
					<circle class="glasses" cx={EYE_N.x} cy={EYE_N.y + 1} r="6.6" />
					<circle class="glasses" cx={EYE_F.x + 0.5} cy={EYE_F.y + 1} r="5.8" />
					<path class="glasses-line" d="M69.5 37 C71 35.5 72 35.5 73.3 36.4 M56.5 37 L46 34" />
				</g>
			{/if}
		</g>

		<!-- wings drawn over the head -->
		{#if L.wing === 'palm'}
			<path class="wing" d="M48 82 C46 66 54 46 68 36 C78 30 90 30 92 36 C92 44 82 50 74 58 C66 66 60 78 56 84 C53 87 49 86 48 82 Z" />
			{#if !small}<path class="line" d="M74 40 L84 38 M70 46 L82 44" />{/if}
		{/if}

		<!-- free props -->
		{#if p === 'thinking'}
			<g class="prop">
				<circle class="bubble" cx="98" cy="24" r="2.6" />
				<circle class="bubble" cx="104" cy="14" r="4" />
				<path class="ink q float" d="M10 30 C10 22 22 22 22 29 C22 34 16 34 16 39 M16 45 L16 45.5" />
			</g>
		{:else if p === 'eureka'}
			<g class="prop">
				<path class="rays" d="M20 16 L14 12 M28 6 L27 0 M12 28 L5 28 M40 10 L44 4" />
				<circle class="bulb" cx="28" cy="22" r="10" />
				<path class="bulb-base" d="M23 31 L33 31 L32 38 L24 38 Z" />
				<path class="line" d="M25 21 C27 25 29 25 31 21" />
			</g>
		{:else if p === 'confused'}
			<g class="prop">
				<path class="ink q float" d="M96 22 C96 14 108 14 108 21 C108 26 102 26 102 31 M102 37 L102 37.5" />
				<path class="ink q small-q float" d="M20 26 C20 21 28 21 28 25 C28 28 24 28 24 31 M24 35 L24 35.4" />
			</g>
		{:else if p === 'tle'}
			<g class="prop">
				<path class="sweat" d="M44 20 C47 25 49 28 47 31 C45 33 41 32 41 29 C41 26 43 23 44 20 Z" />
				<path class="sweat" d="M38 36 C40 40 42 42 40.5 44.5 C39 46 36 45.5 36 43 C36 41 37 38 38 36 Z" />
				<g transform="translate(96 74)">
					<path class="glass-frame" d="M-11 -14 L11 -14 M-11 22 L11 22" />
					<path class="glass" d="M-9 -12 L9 -12 C9 -4 2 0 2 4 C2 8 9 12 9 20 L-9 20 C-9 12 -2 8 -2 4 C-2 0 -9 -4 -9 -12 Z" />
					<path class="sand" d="M-5 -6 L5 -6 C3 -2 1 1 0 3 C-1 1 -3 -2 -5 -6 Z" />
					<path class="sand" d="M-7 19 C-6 13 -2 11 0 10 C2 11 6 13 7 19 Z" />
				</g>
			</g>
		{:else if p === 'ac'}
			<g class="prop">
				<path class="confetti c1" d="M14 20 l6 -3 l1 3 l-6 3 Z" />
				<path class="confetti c2" d="M100 10 l5 2 l-1 3 l-5 -2 Z" />
				<circle class="confetti c3" cx="20" cy="46" r="2.4" />
				<path class="confetti c4" d="M108 30 l3 5 l-3 1 l-3 -5 Z" />
				<circle class="confetti c1" cx="94" cy="20" r="1.8" />
				<g transform="translate(20 92)">
					<circle class="badge-ok" r="11" />
					<path class="badge-mark" d="M-5 0 L-1.5 4 L5.5 -4" />
				</g>
			</g>
		{:else if p === 'wa'}
			<g class="prop">
				<g transform="translate(20 92)">
					<circle class="badge-bad" r="11" />
					<path class="badge-mark" d="M-4.5 -4.5 L4.5 4.5 M4.5 -4.5 L-4.5 4.5" />
				</g>
				{#if !small}<path class="line float" d="M100 18 C103 14 105 16 107 12 M106 26 C109 23 111 25 114 21" />{/if}
			</g>
		{:else if p === 'mle'}
			<g class="prop">
				<path class="balloon-knot" d="M99 34 L106 34 L104 42 Z" />
				<circle class="balloon" cx="102" cy="15" r="16" />
				<path class="shine-b" d="M93 10 C94 6 97 4 100 3.5" />
				<path class="ink float" d="M80 4 L84 8 M118 2 L114 6 M120 22 L116 21" />
				<ellipse class="cheek puff" cx="57" cy="47" rx="6.5" ry="4.5" />
				<path class="sweat" d="M48 22 C51 27 53 30 51 33 C49 35 45 34 45 31 C45 28 47 25 48 22 Z" />
			</g>
		{:else if p === 'detective'}
			<g class="prop">
				<path class="handle" d="M70 49 L82 68" />
				<circle class="lens" cx="64" cy="38" r="11.5" />
				<ellipse class="eye" cx="64" cy="38" rx="5.4" ry="6.8" />
				<circle class="spark" cx="66" cy="35.4" r="2.1" />
				<circle class="lens-rim" cx="64" cy="38" r="11.5" />
				<path class="lens-shine" d="M56 34 C57 31 59 29.5 62 29" />
			</g>
		{:else if p === 'sleeping'}
			<g class="prop">
				<path class="zz" d="M14 34 L22 34 L14 42 L22 42" />
				<path class="zz" d="M22 16 L32 16 L22 26 L32 26" />
			</g>
		{:else if p === 'building'}
			<g class="prop">
				<path class="cone" d="M6 112 L12 86 L18 86 L24 112 Z" />
				<path class="cone-stripe" d="M9 100 L21 100" />
				<path class="cone-base" d="M2 112 L28 112" />
			</g>
		{/if}
	</g>
</svg>

<style>
	.cp-duck {
		--_ink: var(--duck-ink, #3b2a1a);
		--_body: var(--duck-body, #ffd23f);
		--_shade: var(--duck-shade, #f3a71c);
		--_beak: var(--duck-beak, #ff8a3d);
		--_beak-low: var(--duck-beak-shade, #e8622a);
		--_cheek: var(--duck-cheek, #ff8fa3);
		--_sw: 3.2;
		display: inline-block;
		vertical-align: middle;
		overflow: visible;
		flex: none;
	}
	.is-small {
		--_sw: 4.4;
	}
	path,
	circle,
	ellipse {
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.shadow {
		fill: #000;
		opacity: 0.12;
	}
	:global(:root:not([data-theme='light'])) .shadow {
		opacity: 0.35;
	}
	.body {
		fill: var(--_body);
	}
	.body-shade {
		fill: var(--_shade);
	}
	.ink {
		fill: none;
		stroke: var(--_ink);
		stroke-width: var(--_sw);
	}
	.wing {
		fill: var(--duck-wing, #ffc61f);
		stroke: var(--_ink);
		stroke-width: var(--_sw);
	}
	.line {
		fill: none;
		stroke: var(--_ink);
		stroke-width: calc(var(--_sw) * 0.62);
	}
	.line.soft {
		opacity: 0.5;
	}
	.shine {
		fill: #fff;
		opacity: 0.75;
	}
	.tuft {
		fill: var(--_body);
	}
	.cheek {
		fill: var(--_cheek);
		opacity: 0.65;
	}
	.eye {
		fill: var(--_ink);
	}
	.spark {
		fill: #fff;
	}
	.prop .spark {
		stroke: none;
	}
	.lid {
		stroke-width: calc(var(--_sw) * 0.9);
	}
	.lid.thin {
		stroke-width: calc(var(--_sw) * 0.6);
	}
	.brow {
		stroke-width: calc(var(--_sw) * 0.75);
	}
	.beak {
		fill: var(--_beak);
		stroke: var(--_ink);
		stroke-width: var(--_sw);
	}
	.beak-low {
		fill: var(--_beak-low);
		stroke: var(--_ink);
		stroke-width: var(--_sw);
	}
	.mouth {
		fill: #7a2e1c;
		stroke: var(--_ink);
		stroke-width: var(--_sw);
	}
	.tongue {
		fill: #ff7d8f;
	}
	/* props: ink outline, flat fills */
	.prop :where(path, circle):where(:not(.line)) {
		stroke: var(--_ink);
		stroke-width: var(--_sw);
	}
	.motion,
	.rays {
		fill: none;
		stroke: var(--duck-accent, #f2b02e);
		stroke-width: calc(var(--_sw) * 0.8);
	}
	.motion {
		stroke: var(--_ink);
		opacity: 0.45;
	}
	.bubble {
		fill: #fff;
	}
	.cp-duck .prop .float,
	.cp-duck .float {
		stroke: var(--duck-float, var(--sl-color-gray-2, #6b7280));
	}
	.sticker-beak {
		fill: var(--_beak);
	}
	.q {
		stroke-width: calc(var(--_sw) * 0.95);
	}
	.small-q {
		opacity: 0.7;
	}
	.bulb {
		fill: #fff3a8;
	}
	.prop .bulb-base {
		fill: #9aa6bd;
	}
	.prop .sweat {
		fill: #7cc7ff;
		stroke-width: calc(var(--_sw) * 0.6);
	}
	.glass {
		fill: #e3f3ff;
	}
	.glass-frame {
		fill: none;
		stroke-width: calc(var(--_sw) * 1.3) !important;
	}
	.prop .sand {
		fill: #f2b02e;
		stroke: none;
	}
	.hat-party {
		fill: #b48ae6;
	}
	.prop .hat-stripe {
		fill: none;
		stroke: #fff;
		stroke-width: calc(var(--_sw) * 0.9);
	}
	.pom {
		fill: #fff;
	}
	.prop .confetti {
		stroke: none;
	}
	.c1 {
		fill: #e5534b;
	}
	.c2 {
		fill: #3d7be0;
	}
	.c3 {
		fill: #3fb27f;
	}
	.c4 {
		fill: #b48ae6;
	}
	.badge-ok {
		fill: var(--cp-mark-done, #3fb27f);
	}
	.badge-bad {
		fill: var(--cp-mark-bad, #e5534b);
	}
	.prop .badge-mark {
		fill: none;
		stroke: #fff;
		stroke-width: calc(var(--_sw) * 1.05);
	}
	.cap {
		fill: #6f9fe8;
	}
	.cap-band {
		fill: #fff;
	}
	.hardhat,
	.hardhat-brim {
		fill: #ff9f1c;
	}
	.prop .hardhat-rib {
		fill: none;
		stroke-width: calc(var(--_sw) * 0.7);
	}
	.cone {
		fill: #ff7a30;
	}
	.prop .cone-stripe {
		stroke: #fff;
		stroke-width: calc(var(--_sw) * 1.2);
	}
	.deer,
	.deer-brim {
		fill: #b98b5e;
	}
	.deer-bow {
		fill: #8a5f3a;
	}
	.lens {
		fill: #dff1ff;
		opacity: 0.55;
	}
	.prop .lens {
		stroke: none;
	}
	.lens-rim {
		fill: none;
		stroke-width: calc(var(--_sw) * 1.25) !important;
	}
	.prop .handle {
		stroke: #8a5f3a;
		stroke-width: calc(var(--_sw) * 2.4);
	}
	.prop .lens-shine,
	.prop .shine-b {
		fill: none;
		stroke: #fff;
		stroke-width: calc(var(--_sw) * 0.8);
	}
	.glasses {
		fill: rgba(255, 255, 255, 0.25);
	}
	.prop .glasses-line {
		fill: none;
	}
	.book-b {
		fill: #3d7be0;
	}
	.page {
		fill: #fffdf5;
	}
	.laptop {
		fill: #9aa6bd;
	}
	.laptop-base {
		fill: #c5cddc;
	}
	.sticker {
		fill: #ffd23f;
	}
	.prop .zz {
		fill: none;
		stroke: #6f9fe8;
		stroke-width: calc(var(--_sw) * 0.9);
	}
	.balloon {
		fill: #e5534b;
	}
	.balloon-knot {
		fill: #e5534b;
	}
</style>
