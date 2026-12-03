/**
 * Static figures and numbers of the String Hashing page (EN and VI). The overview is a frame built from the
 * engine's prefixHashes; the step figures are steps of bordersDemo (the template's constructor and the
 * Finding Borders loop) picked by message; the counterexample is the collision step of the engine's window
 * demo. figures.test.ts asserts every number the page prints. Convention: 0-based, half-open s[l, r).
 */
import { collect, type Lang, type Step } from '../kit/types';
import { charValue, getHash, prefixHashes, showHash, type StrFrame } from '../engines/strings/types';
import { BORDERS_EXAMPLE, WINDOWS_EXAMPLE, bordersDemo, hashPageDemo, modValue } from './demos';

const T = {
	en: {
		s: 'string s, value = code + 1 below',
		box: 's[8, 10) = ab',
		pref: 'pref[i] = hash of s[0, i)',
		power: 'power[i] = B^i',
		arc: '·B² + hash(ab)',
		lRead: 'pref[8] and B² read',
		lOut: 'pref[10], which contains them',
		lSub: 'the piece whose hash we want',
	},
	vi: {
		s: 'xâu s, giá trị = mã + 1 bên dưới',
		box: 's[8, 10) = ab',
		pref: 'pref[i] = mã băm của s[0, i)',
		power: 'power[i] = B^i',
		arc: '·B² + mã(ab)',
		lRead: 'đọc pref[8] và B²',
		lOut: 'pref[10], chứa cả hai',
		lSub: 'đoạn cần lấy mã băm',
	},
} as const;

const params = () => ({ base: BigInt(BORDERS_EXAMPLE.base), mod: modValue(BORDERS_EXAMPLE.mod) });

/** F1: pref[10] = pref[8]·B² + hash("ab"), so get(8, 10) = pref[10] − pref[8]·power[2]. */
export function overview(lang: Lang): StrFrame {
	const t = T[lang];
	const s = BORDERS_EXAMPLE.s;
	const p = params();
	const h = prefixHashes(s, p);
	const get = getHash(h, 8, 10, p);
	return {
		rows: [
			{ title: t.s, values: [...s], subs: [...s].map((c) => String(charValue(c))), box: { from: 8, to: 9, label: t.box, mark: 'active' } },
			{ title: t.pref, values: h.pref.map(showHash), marks: { 8: 'candidate', 10: 'visited' }, arcs: [{ from: 8, to: 10, label: t.arc, mark: 'candidate' }] },
			{ title: t.power, values: h.power.map(showHash), marks: { 2: 'candidate' } },
		],
		stats: [
			{ label: 'B', value: BORDERS_EXAMPLE.base },
			{ label: 'M', value: BORDERS_EXAMPLE.mod },
			{ label: 'get(8, 10)', value: get.toString(), mark: 'active' },
			{ label: 'get(0, 2)', value: getHash(h, 0, 2, p).toString() },
		],
		legend: [
			{ mark: 'active', label: t.lSub },
			{ mark: 'candidate', label: t.lRead },
			{ mark: 'visited', label: t.lOut },
		],
		result: { pref8: h.pref[8], pref10: h.pref[10], power2: h.power[2], get, get02: getHash(h, 0, 2, p) },
	};
}

type S = Step<StrFrame>;
const at = (steps: S[], pred: (s: S) => boolean) => {
	const k = steps.findIndex(pred);
	if (k < 0) throw new Error('figure step not found');
	return k;
};

/** Steps of the borders demo on abcababcab shown by the worked example. */
export function borderSteps() {
	const s = collect(bordersDemo.run(BORDERS_EXAMPLE, 'en'));
	return {
		total: s.length,
		built: at(s, (x) => x.msg === 'pref' && x.vars?.i === BORDERS_EXAMPLE.s.length - 1),
		len1: at(s, (x) => x.vars?.len === 1),
		len2: at(s, (x) => x.vars?.len === 2),
		len3: at(s, (x) => x.vars?.len === 3),
		len5: at(s, (x) => x.vars?.len === 5),
		done: s.length - 1,
	};
}

/** Counterexample: the first collision step of the window demo with M = 61. */
export function collisionStep() {
	const s = collect(hashPageDemo.run(WINDOWS_EXAMPLE, 'en'));
	return at(s, (x) => x.msg === 'collision');
}
