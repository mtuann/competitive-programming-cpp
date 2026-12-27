<script lang="ts">
	/**
	 * 2D plane primitive: grid + axes with auto-fit, points, segments, rays, polygons, circles,
	 * half-planes and signed-area triangles, colored by the shared marks. Equal scale on both axes,
	 * y up. Pure SVG: renders on the server, scales down to phone width.
	 */
	import { scrollRegion } from '../../kit/scroll-region';
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import type { Mark } from '../../kit/marks';
	import type { Lang } from '../../kit/types';
	import { geoLabels } from './labels';
	import { clipHalfPlane, clipLine, fitView, niceStep, orient, sub, type Dir, type Pt, type Scene } from './types';

	let { scene, lang = 'en', maxWidth = 440 }: { scene: Scene; lang?: Lang; maxWidth?: number } = $props();

	const uid = $props.id();
	const clipId = `cpe-plane-${uid}`;
	const PW = 400; // plot width budget (px, viewBox units)
	const PH = 340; // plot height budget
	const M = { l: 26, r: 10, t: 10, b: 22 };

	const box = $derived(fitView(scene));
	const sx = $derived(box.x[1] - box.x[0] || 1);
	const sy = $derived(box.y[1] - box.y[0] || 1);
	const k = $derived(Math.min(PW / sx, PH / sy));
	const W = $derived(M.l + sx * k + M.r);
	const H = $derived(M.t + sy * k + M.b);
	const X = (x: number) => M.l + (x - box.x[0]) * k;
	const Y = (y: number) => M.t + (box.y[1] - y) * k;
	const P = (p: Pt) => `${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`;

	const showGrid = $derived(scene.grid ?? true);
	const ticks = $derived.by(() => {
		const st = niceStep(Math.max(sx, sy), Math.max(sx, sy) * k);
		const xs: number[] = [];
		const ys: number[] = [];
		for (let v = Math.ceil(box.x[0] / st) * st; v <= box.x[1]; v += st) xs.push(v);
		for (let v = Math.ceil(box.y[0] / st) * st; v <= box.y[1]; v += st) ys.push(v);
		return { xs, ys };
	});

	function segEnds(p: Pt, d: Pt, t0: number, t1: number) {
		const r = clipLine(p, d, box, t0, t1);
		return r ? { a: [p[0] + r[0] * d[0], p[1] + r[0] * d[1]] as Pt, b: [p[0] + r[1] * d[0], p[1] + r[1] * d[1]] as Pt } : null;
	}
	function arrowHead(a: Pt, b: Pt) {
		const [x1, y1, x2, y2] = [X(a[0]), Y(a[1]), X(b[0]), Y(b[1])];
		const len = Math.hypot(x2 - x1, y2 - y1) || 1;
		const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
		const [hx, hy] = [x2 - ux * 9, y2 - uy * 9];
		return `M${x2} ${y2} L${hx - uy * 4.5} ${hy + ux * 4.5} L${hx + uy * 4.5} ${hy - ux * 4.5} z`;
	}
	const OFF: Record<Dir, [number, number, 'start' | 'middle' | 'end']> = {
		n: [0, -9, 'middle'],
		s: [0, 17, 'middle'],
		e: [8, 4, 'start'],
		w: [-8, 4, 'end'],
		ne: [6, -6, 'start'],
		nw: [-6, -6, 'end'],
		se: [6, 14, 'start'],
		sw: [-6, 14, 'end'],
	};
	const triMark = (a: Pt, b: Pt, c: Pt): Mark => {
		const o = orient(a, b, c);
		return o > 0 ? 'done' : o < 0 ? 'bad' : 'muted';
	};
	const mid = (a: Pt, b: Pt): [number, number] => [(X(a[0]) + X(b[0])) / 2, (Y(a[1]) + Y(b[1])) / 2];
	const t = $derived(geoLabels[lang]);
	const aria = $derived(
		[scene.title ?? t.figure, ...(scene.points ?? []).map((p) => `${p.label ?? ''}(${p.at[0]}, ${p.at[1]})`)].join(', '),
	);
</script>

<div class="cpv-scroll cpv-fit" use:scrollRegion>
<svg class="cpv-svg plane" viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`} style={svgFit(W, undefined, Math.min(maxWidth, W))} role="img" aria-label={aria}>
	<defs>
		<clipPath id={clipId}>
			<rect x={M.l} y={M.t} width={sx * k} height={sy * k} />
		</clipPath>
	</defs>
	{#if showGrid}
		{#each ticks.xs as v (v)}
			<line class="grid" class:axis={v === 0 && (scene.axes ?? true)} x1={X(v)} x2={X(v)} y1={M.t} y2={M.t + sy * k} />
			<text class="cpv-sub" x={X(v)} y={H - 6} text-anchor="middle">{v}</text>
		{/each}
		{#each ticks.ys as v (v)}
			<line class="grid" class:axis={v === 0 && (scene.axes ?? true)} x1={M.l} x2={M.l + sx * k} y1={Y(v)} y2={Y(v)} />
			<text class="cpv-sub" x={M.l - 5} y={Y(v) + 3.5} text-anchor="end">{v}</text>
		{/each}
	{/if}
	<rect class="frame" x={M.l} y={M.t} width={sx * k} height={sy * k} />

	<g clip-path={`url(#${clipId})`}>
		{#each scene.halfPlanes ?? [] as h, i (i)}
			{@const poly = clipHalfPlane(h.a, h.b, box)}
			{@const line = segEnds(h.a, sub(h.b, h.a), -Infinity, Infinity)}
			<g class="g-el" data-mark={h.mark ?? 'range'}>
				{#if poly.length >= 3}<polygon class="hp" points={poly.map(P).join(' ')} />{/if}
				{#if line}<line class="hp-edge" x1={X(line.a[0])} y1={Y(line.a[1])} x2={X(line.b[0])} y2={Y(line.b[1])} />{/if}
			</g>
		{/each}

		{#each scene.polygons ?? [] as pg, i (i)}
			<g class="g-el" data-mark={pg.mark}>
				{#if pg.open}
					<polyline class="poly open" points={pg.pts.map(P).join(' ')} />
				{:else}
					<polygon class="poly" class:nofill={pg.fill === false} points={pg.pts.map(P).join(' ')} />
				{/if}
			</g>
		{/each}

		{#each scene.triangles ?? [] as tr, i (i)}
			{@const m = tr.mark ?? triMark(tr.a, tr.b, tr.c)}
			{@const o = orient(tr.a, tr.b, tr.c)}
			<g class="g-el tri" data-mark={m === 'muted' ? undefined : m}>
				<polygon class="tri-fill" points={[tr.a, tr.b, tr.c].map(P).join(' ')} />
			</g>
			{@const cx = (X(tr.a[0]) + X(tr.b[0]) + X(tr.c[0])) / 3}
			{@const cy = (Y(tr.a[1]) + Y(tr.b[1]) + Y(tr.c[1])) / 3}
			<text class="tri-sign" x={cx} y={cy + 5} text-anchor="middle">{tr.label ?? (o > 0 ? '+' : o < 0 ? '−' : '0')}</text>
		{/each}

		{#each scene.circles ?? [] as c, i (i)}
			<g class="g-el" data-mark={c.mark}>
				<circle class="circ" class:filled={c.fill} cx={X(c.c[0])} cy={Y(c.c[1])} r={c.r * k} />
			</g>
		{/each}

		{#each scene.rays ?? [] as r, i (i)}
			{@const e = segEnds(r.from, sub(r.through, r.from), 0, Infinity)}
			{#if e}
				<g class="g-el" data-mark={r.mark}>
					<line class="seg" class:dashed={r.dashed} x1={X(e.a[0])} y1={Y(e.a[1])} x2={X(e.b[0])} y2={Y(e.b[1])} />
					<path class="head" d={arrowHead(e.a, e.b)} />
				</g>
			{/if}
		{/each}
	</g>

	{#each scene.segments ?? [] as g, i (i)}
		<g class="g-el" data-mark={g.mark}>
			<line class="seg" class:dashed={g.dashed} x1={X(g.a[0])} y1={Y(g.a[1])} x2={X(g.b[0])} y2={Y(g.b[1])} />
			{#if g.arrow}<path class="head" d={arrowHead(g.a, g.b)} />{/if}
		</g>
	{/each}

	{#each scene.points ?? [] as p, i (i)}
		{@const [dx, dy, anchor] = OFF[p.dir ?? 'ne']}
		<g class="g-el pt" data-mark={p.mark}>
			<circle class="dot" cx={X(p.at[0])} cy={Y(p.at[1])} r="4.6" />
			{#if p.label}<text class="lbl" x={X(p.at[0]) + dx} y={Y(p.at[1]) + dy} text-anchor={anchor}>{p.label}</text>{/if}
		</g>
	{/each}

	<!-- text labels last so they sit on top -->
	{#each scene.segments ?? [] as g, i (i)}
		{#if g.label}
			{@const [mx, my] = mid(g.a, g.b)}
			<g class="g-el" data-mark={g.mark}><text class="lbl small" x={mx} y={my - 6} text-anchor="middle">{g.label}</text></g>
		{/if}
	{/each}
	{#each scene.polygons ?? [] as pg, i (i)}
		{#if pg.label && pg.pts.length}
			{@const cx = pg.pts.reduce((s, p) => s + X(p[0]), 0) / pg.pts.length}
			{@const cy = pg.pts.reduce((s, p) => s + Y(p[1]), 0) / pg.pts.length}
			<g class="g-el" data-mark={pg.mark}><text class="lbl small" x={cx} y={cy + 4} text-anchor="middle">{pg.label}</text></g>
		{/if}
	{/each}
	{#each scene.rays ?? [] as r, i (i)}
		{#if r.label}
			<g class="g-el" data-mark={r.mark}><text class="lbl small" x={X(r.from[0]) + 14} y={Y(r.from[1]) - 7}>{r.label}</text></g>
		{/if}
	{/each}
	{#each scene.halfPlanes ?? [] as h, i (i)}
		{#if h.label}
			{@const [mx, my] = mid(h.a, h.b)}
			<g class="g-el" data-mark={h.mark ?? 'range'}><text class="lbl small" x={mx} y={my - 8} text-anchor="middle">{h.label}</text></g>
		{/if}
	{/each}
</svg>
</div>

<style>
	.plane {
		font-variant-ligatures: none;
	}
	.grid {
		stroke: var(--cp-viz-border);
		stroke-width: 0.8;
	}
	.grid.axis {
		stroke: var(--sl-color-gray-3);
		stroke-width: 1.4;
	}
	.frame {
		fill: none;
		stroke: var(--cp-viz-border);
	}
	.g-el {
		--g-c: var(--cp-viz-edge);
	}
	.g-el[data-mark] {
		--g-c: var(--cp-mark-color, var(--cp-viz-edge));
	}
	.seg {
		stroke: var(--g-c);
		stroke-width: 2.4;
		stroke-linecap: round;
	}
	.g-el:not([data-mark]) .seg {
		stroke-width: 1.8;
	}
	.dashed {
		stroke-dasharray: 6 4;
	}
	.head {
		fill: var(--g-c);
	}
	.poly {
		stroke: var(--g-c);
		stroke-width: 2;
		fill: var(--g-c);
		fill-opacity: 0.16;
		stroke-linejoin: round;
	}
	.poly.open,
	.poly.nofill {
		fill: none;
	}
	.g-el:not([data-mark]) .poly {
		fill: var(--sl-color-accent);
		fill-opacity: 0.1;
		stroke: var(--sl-color-gray-2);
		stroke-width: 1.6;
	}
	.g-el:not([data-mark]) .poly.open,
	.g-el:not([data-mark]) .poly.nofill {
		fill: none;
	}
	.hp {
		fill: var(--g-c);
		fill-opacity: 0.12;
	}
	.hp-edge {
		stroke: var(--g-c);
		stroke-width: 1.4;
		stroke-dasharray: 5 4;
	}
	.tri-fill {
		fill: var(--g-c);
		fill-opacity: 0.3;
		stroke: var(--g-c);
		stroke-width: 1.2;
		stroke-dasharray: 3 3;
	}
	.g-el.tri:not([data-mark]) {
		--g-c: var(--sl-color-gray-3);
	}
	.tri-sign {
		fill: var(--sl-color-white);
		font-size: 15px;
		font-weight: 800;
		paint-order: stroke;
		stroke: var(--cp-viz-bg);
		stroke-width: 3px;
	}
	.circ {
		fill: none;
		stroke: var(--g-c);
		stroke-width: 2;
	}
	.circ.filled {
		fill: var(--g-c);
		fill-opacity: 0.14;
	}
	.dot {
		fill: var(--g-c);
		stroke: var(--cp-viz-bg);
		stroke-width: 1.5;
	}
	.pt:not([data-mark]) .dot {
		fill: var(--sl-color-gray-2);
	}
	.pt[data-mark='active'] .dot {
		r: 6.2;
	}
	.lbl {
		fill: var(--sl-color-white);
		font-size: 12px;
		font-weight: 700;
		paint-order: stroke;
		stroke: var(--cp-viz-bg);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.lbl.small {
		font-size: 11px;
		fill: var(--g-c);
	}
	.g-el:not([data-mark]) .lbl.small {
		fill: var(--sl-color-gray-2);
	}
</style>
