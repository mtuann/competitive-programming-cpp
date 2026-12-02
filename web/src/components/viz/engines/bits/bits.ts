/**
 * bits engine: masks drawn as bit columns. Rows are numbers / masks, columns are bit positions
 * (highest on the left, like written binary), set bits are highlighted, an operation's result row is
 * drawn under a rule. A page's generator yields Step<BitsState>.
 */
import type { Mark } from '../../kit/marks';

export interface BitRow {
	/** Text on the left, e.g. "x", "−x", "x & −x", "mask 5". */
	label: string;
	/** The number; drawn as its lowest `width` bits (two's complement for negatives). */
	value: number;
	/** Text right of the bits; default: the decimal value. Use '' to hide. */
	note?: string | number;
	/** Mark for the label and note (e.g. 'active' for the current mask). */
	mark?: Mark;
	/** Mark used for the set bits of this row (default 'visited', or 'done' for a result row). */
	setMark?: Mark | null;
	/** Per-bit-position overrides (null = draw neutral). */
	bitMarks?: Record<number, Mark | null>;
	/** Draw a rule above this row: it is the result of the rows above. */
	result?: boolean;
	/** Fade the whole row (out of play). */
	muted?: boolean;
	/** Extra cells after the note, e.g. f[mask] in SOS DP. */
	cells?: (string | number)[];
	cellMarks?: (Mark | undefined)[];
}

export interface BitsState {
	/** Number of bit columns (1..16). */
	width: number;
	rows: BitRow[];
	/** Mark a whole bit column, e.g. the bit an SOS layer handles ('range'). */
	colMarks?: Record<number, Mark>;
	/** Headers for `cells`. */
	cellHeaders?: string[];
	/** Show 2^i under each bit index (default true). */
	weights?: boolean;
	title?: string;
	/** Optional array strip under the bits (e.g. submasks found so far, Fenwick indices visited). */
	strip?: { title?: string; values: (string | number)[]; marks?: Record<number, Mark | undefined>; subs?: (string | number | undefined)[] };
}

/** Bit `i` of `value` within `width` bits (two's complement for negative values). */
export const bitAt = (value: number, i: number) => (value >> i) & 1;

/** `value` as a binary string of exactly `width` digits. */
export function toBinary(value: number, width: number): string {
	let s = '';
	for (let i = width - 1; i >= 0; i--) s += bitAt(value, i);
	return s;
}

export const popcount = (x: number) => {
	let c = 0;
	for (let v = x >>> 0; v; v &= v - 1) c++;
	return c;
};

export const lowbit = (x: number) => x & -x;

/** Mark of bit `i` in a row (undefined = neutral). Precedence: bitMarks > colMarks (for 0 bits) > set-bit mark. */
export function bitMark(row: BitRow, i: number, colMarks: Record<number, Mark> = {}): Mark | undefined {
	if (row.bitMarks && i in row.bitMarks) return row.bitMarks[i] ?? undefined;
	if (bitAt(row.value, i)) {
		if (row.setMark === null) return colMarks[i];
		return row.setMark ?? (row.result ? 'done' : 'visited');
	}
	return colMarks[i];
}

/** Marks drawn by a state, for the legend. */
export function marksIn(s: BitsState): Mark[] {
	const out = new Set<Mark>();
	for (const r of s.rows) {
		if (r.mark) out.add(r.mark);
		if (r.muted) out.add('muted');
		for (let i = 0; i < s.width; i++) {
			const m = bitMark(r, i, s.colMarks);
			if (m) out.add(m);
		}
		for (const m of r.cellMarks ?? []) if (m) out.add(m);
	}
	for (const m of Object.values(s.strip?.marks ?? {})) if (m) out.add(m);
	return [...out];
}
