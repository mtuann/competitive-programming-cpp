/**
 * Area tiles: keyframe tracks shared by the build-time renderer and the tiny client driver.
 *
 * Every animated SVG element carries `data-a="o=0:0,.1:1;x=..."`: one track per property, each a list of
 * (t, value) keys on the tile's loop clock t in [0, 1). The build renders the still frame (the value of every
 * track at the tile's `still` time) as an inline style, so the page is meaningful without JS and with reduced
 * motion; the driver only re-evaluates the same tracks while the tile is on screen.
 */

/** o opacity, x/y translate (viewBox units), s scale, d stroke-dashoffset (path with pathLength=1). */
export type Prop = 'o' | 'x' | 'y' | 's' | 'd';
export type Key = readonly [t: number, v: number];
export type Tracks = Partial<Record<Prop, readonly Key[]>>;

const PROPS: readonly Prop[] = ['o', 'x', 'y', 's', 'd'];

/** Smoothstep easing between consecutive keys: calm starts and stops, no overshoot. */
const ease = (p: number) => p * p * (3 - 2 * p);

/** Value of a track at time t (keys sorted by t; held constant before the first and after the last key). */
export function valueAt(keys: readonly Key[], t: number): number {
	if (keys.length === 0) return 0;
	if (t <= keys[0]![0]) return keys[0]![1];
	for (let i = 1; i < keys.length; i++) {
		const [t1, v1] = keys[i]!;
		if (t <= t1) {
			const [t0, v0] = keys[i - 1]!;
			if (t1 === t0) return v1;
			return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
		}
	}
	return keys[keys.length - 1]![1];
}

const num = (v: number) => {
	const r = Math.round(v * 1000) / 1000;
	return (Object.is(r, -0) ? 0 : r).toString().replace(/^0\./, '.').replace(/^-0\./, '-.');
};

export function encodeTracks(tracks: Tracks): string {
	return PROPS.filter((p) => tracks[p]?.length)
		.map((p) => `${p}=${tracks[p]!.map(([t, v]) => `${num(t)}:${num(v)}`).join(',')}`)
		.join(';');
}

export function decodeTracks(s: string): Tracks {
	const out: Record<string, Key[]> = {};
	for (const part of s.split(';')) {
		const [p, list] = part.split('=');
		if (!p || !list) continue;
		out[p] = list.split(',').map((kv) => {
			const [t, v] = kv.split(':');
			return [Number(t), Number(v)] as const;
		});
	}
	return out as Tracks;
}

export interface FrameStyle {
	opacity?: string;
	transform?: string;
	strokeDashoffset?: string;
}

/** CSS values of all tracks at time t; properties without a track are left unset. */
export function styleAt(tracks: Tracks, t: number): FrameStyle {
	const out: FrameStyle = {};
	const at = (p: Prop) => (tracks[p] ? valueAt(tracks[p]!, t) : undefined);
	const o = at('o');
	if (o !== undefined) out.opacity = num(Math.min(1, Math.max(0, o)));
	const x = at('x');
	const y = at('y');
	const s = at('s');
	if (x !== undefined || y !== undefined || s !== undefined) {
		const parts: string[] = [];
		if (x !== undefined || y !== undefined) parts.push(`translate(${num(x ?? 0)}px,${num(y ?? 0)}px)`);
		if (s !== undefined) parts.push(`scale(${num(Math.max(0, s))})`);
		out.transform = parts.join(' ');
	}
	const d = at('d');
	if (d !== undefined) out.strokeDashoffset = num(d);
	return out;
}

/** The same style as an inline `style` attribute value, leaving out values equal to the CSS defaults. */
export function styleAttr(tracks: Tracks, t: number): string {
	const s = styleAt(tracks, t);
	const transform = s.transform?.replace('translate(0px,0px)', '').replace('scale(1)', '').trim();
	return [
		s.opacity !== undefined && s.opacity !== '1' ? `opacity:${s.opacity}` : '',
		transform ? `transform:${transform}` : '',
		s.strokeDashoffset !== undefined && s.strokeDashoffset !== '0' ? `stroke-dashoffset:${s.strokeDashoffset}` : '',
	]
		.filter(Boolean)
		.join(';');
}
