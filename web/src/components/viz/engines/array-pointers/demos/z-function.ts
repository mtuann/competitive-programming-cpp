/** Demo: Z-function with the Z-box [l, r) (templates/strings/z-function.cpp). */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import template from '../../../../../../../templates/strings/z-function.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { apErrors } from '../labels';
import type { ApBracket, ApFrame, ApPointer } from '../types';
import { parseWord, randomWord } from './strings-common';

export const Z_CODE = extractBlock(template, 'vector<int> z_function');

export function bruteZ(s: string): number[] {
	return [...s].map((_, i) => {
		if (i === 0) return 0;
		let k = 0;
		while (i + k < s.length && s[k] === s[i + k]) k++;
		return k;
	});
}

const text = {
	en: { s: 's with the Z-box [l, r)', shifted: 's again, from under i', z: 'z[i] = LCP of s and s[i..]', box: 'Z-box', known: 'known from the Z-box', match: 'matched', mismatch: 'mismatch' },
	vi: { s: 's cùng Z-box [l, r)', shifted: 's lần nữa, bắt đầu dưới i', z: 'z[i] = LCP của s và s[i..]', box: 'Z-box', known: 'biết sẵn nhờ Z-box', match: 'đã khớp', mismatch: 'không khớp' },
} satisfies Record<Lang, Record<string, string>>;

type Phase = 'none' | 'start' | 'extend' | 'box';

export function* zFunction(s: string, lang: Lang, code = Z_CODE): Generator<Step<ApFrame>> {
	const n = s.length;
	const t = text[lang];
	const chars = [...s];
	const L = { init: lineOf(code, 'int l = 0, r = 0'), reuse: lineOf(code, 'if (i < r) z[i]'), ext: lineOf(code, 'while (i + z[i] < n'), box: lineOf(code, 'l = i;'), ret: lineOf(code, 'return z') };
	const z = new Array<number | null>(n).fill(null);
	if (n) z[0] = 0;
	let l = 0;
	let r = 0;

	const frame = (i: number, zi: number, known: number, phase: Phase): ApFrame => {
		const live = i > 0 && i < n && phase !== 'none';
		const sm: Record<number, Mark | undefined> = {};
		const shm: Record<number, Mark | undefined> = {};
		const brackets: ApBracket[] = r > l ? [{ from: l, to: r - 1, label: `${t.box} [${l}, ${r})`, mark: phase === 'box' ? 'done' : undefined }] : [];
		const pointers: ApPointer[] = [];
		if (live) {
			pointers.push({ at: i, label: 'i', mark: 'active' });
			if (phase === 'start' && known > 0) pointers.push({ at: i - l, label: 'i−l', mark: 'candidate' });
			for (let x = 0; x < zi; x++) {
				const m: Mark = x < known ? 'candidate' : 'done';
				sm[i + x] = m;
				shm[x] = m;
			}
			if (phase !== 'start' && i + zi < n) (sm[i + zi] = 'bad'), (shm[zi] = 'bad');
			if (phase === 'start' && i + zi < n) (sm[i + zi] = 'active'), (shm[zi] = 'active');
		}
		const zm: Record<number, Mark | undefined> = { 0: 'muted' };
		if (i >= n) for (let x = 1; x < n; x++) zm[x] = 'done';
		else if (live) zm[i] = phase === 'start' ? 'active' : 'done';
		if (live && phase === 'start' && known > 0) zm[i - l] = 'candidate';
		return {
			rows: [
				{ title: t.s, values: chars, marks: sm, pointers, brackets },
				...(live ? [{ title: t.shifted, values: chars.slice(0, n - i), offset: i, marks: shm }] : []),
				{ title: t.z, values: z.map((v, k) => (k === 0 ? '–' : v === null ? '·' : v)), marks: zm },
			],
			stats: [
				{ label: 'i', value: live ? i : '—' },
				{ label: 'l', value: l },
				{ label: 'r', value: r },
				{ label: 'z[i]', value: live ? zi : '—' },
			],
			legend: [
				{ mark: 'candidate', label: t.known },
				{ mark: 'done', label: t.match },
				{ mark: 'bad', label: t.mismatch },
			],
		};
	};

	yield { state: frame(0, 0, 0, 'none'), line: L.init, msg: 'init', vars: { n, l, r } };
	for (let i = 1; i < n; i++) {
		let zi = 0;
		if (i < r) zi = Math.min(r - i, z[i - l]!);
		const known = zi;
		z[i] = zi;
		yield {
			state: frame(i, zi, known, 'start'),
			line: L.reuse,
			msg: i < r ? 'reuse' : 'fresh',
			vars: { i, l, r, 'z[i]': zi },
			args: { il: i - l, zil: i < r ? z[i - l]! : 0, ri: r - i, start: zi },
		};
		while (i + zi < n && s[zi] === s[i + zi]) zi++;
		z[i] = zi;
		const extra = zi - known;
		yield {
			state: frame(i, zi, known, 'extend'),
			line: L.ext,
			msg: i + zi >= n ? 'extend.end' : 'extend',
			vars: { i, 'z[i]': zi },
			args: { extra, a: s[zi] ?? '', b: s[i + zi] ?? '', pos: i + zi, zi },
		};
		if (i + zi > r) {
			l = i;
			r = i + zi;
			yield { state: frame(i, zi, known, 'box'), line: L.box, msg: 'box', vars: { i, l, r }, args: {} };
		}
	}
	yield { state: frame(n, 0, 0, 'none'), line: L.ret, msg: 'done', vars: { z: z.join(' ') }, args: { n } };
}

export const zMessages: Messages = {
	en: {
		init: 'z[i] is the length of the longest common prefix of s and s[i..]. The Z-box [l, r) is the rightmost match found so far: s[l..r) equals s[0..r-l).',
		reuse: 'i = {i} is inside the Z-box, so s[i..r) is a copy of s[{il}..). Reuse: z[i] starts at min(r − i, z[{il}]) = min({ri}, {zil}) = {start}.',
		fresh: 'i = {i} is outside the Z-box: nothing is known, start from z[i] = 0.',
		extend: 'Compare character by character: {extra} new match(es), then s[{zi}] = {a} ≠ s[{pos}] = {b}. z[{i}] = {zi}.',
		'extend.end': 'Compare character by character: {extra} new match(es), reaching the end of s. z[{i}] = {zi}.',
		box: 'The match reaches past r, so it becomes the new Z-box: l = {l}, r = {r}.',
		done: 'Done. r only moves right and each new comparison that matches pushes r, so the total work is O(n) for n = {n}.',
	},
	vi: {
		init: 'z[i] là độ dài tiền tố chung dài nhất của s và s[i..]. Z-box [l, r) là đoạn khớp xa nhất về bên phải tìm được tới giờ: s[l..r) bằng s[0..r-l).',
		reuse: 'i = {i} nằm trong Z-box, nên s[i..r) là bản sao của s[{il}..). Dùng lại: z[i] bắt đầu từ min(r − i, z[{il}]) = min({ri}, {zil}) = {start}.',
		fresh: 'i = {i} nằm ngoài Z-box: chưa biết gì, bắt đầu với z[i] = 0.',
		extend: 'So từng ký tự: thêm {extra} ký tự khớp, rồi s[{zi}] = {a} ≠ s[{pos}] = {b}. z[{i}] = {zi}.',
		'extend.end': 'So từng ký tự: thêm {extra} ký tự khớp, chạm tới cuối s. z[{i}] = {zi}.',
		box: 'Đoạn khớp vượt qua r, nên nó thành Z-box mới: l = {l}, r = {r}.',
		done: 'Xong. r chỉ tiến sang phải và mỗi phép so khớp mới đều đẩy r, nên tổng công việc là O(n) với n = {n}.',
	},
};

export const zDemo: EngineDemo<string, ApFrame> = {
	id: 'z-func',
	code: Z_CODE,
	messages: zMessages,
	errors: apErrors,
	fields: [{ key: 's', label: { en: 'String s', vi: 'Xâu s' }, hint: { en: 'a–z, 1–12 letters', vi: 'a–z, 1–12 chữ' } }],
	example: 'aabxaabxcaab',
	random: (rnd) => randomWord(rnd, randInt(rnd, 7, 11), rnd() < 0.6 ? 'ab' : 'abc'),
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s ?? ''),
	run: (s, lang) => zFunction(s, lang),
};
