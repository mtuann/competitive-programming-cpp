/**
 * Reusable vitest checks every engine demo must pass (imported by each engine's test file).
 * Kept free of vitest imports so it can be type-checked with the app; pass `expect` in.
 */
import { format, type Lang } from '../types';
import { fieldParts, partsToFields, stepsOf, type EngineDemo } from './demo';
import { decodeHash, encodeHash } from './hash';
import { seeded } from './rng';

type Expect = (value: unknown, message?: string) => {
	toBe(v: unknown): void;
	toEqual(v: unknown): void;
	toBeTruthy(): void;
	toBeGreaterThan(v: number): void;
	toBeGreaterThanOrEqual(v: number): void;
	toBeLessThanOrEqual(v: number): void;
	not: { toMatch(r: RegExp): void };
};

/**
 * A placeholder that `format` left in the text: `{name}` with no value, or `{z[i]}` / `{dp[i][j]}` / `{a.len}`,
 * which `format` never fills (only `{word}` names are substituted; pass such values as args with plain names).
 */
export const LEFTOVER = /\{[\w.']+(?:\[[\w.+\-']*\])*\}/;

export function checkDemoContract<I, F>(expect: Expect, demo: EngineDemo<I, F>, opts: { minSteps?: number; maxSteps?: number; randomRuns?: number } = {}) {
	const langs: Lang[] = ['en', 'vi'];
	// message tables
	expect(Object.keys(demo.messages.vi).sort(), 'vi messages').toEqual(Object.keys(demo.messages.en).sort());
	expect(Object.keys(demo.errors.vi).sort(), 'vi errors').toEqual(Object.keys(demo.errors.en).sort());
	for (const f of demo.fields) {
		expect(f.label.en && f.label.vi, `field ${f.key}`).toBeTruthy();
		expect(/^[a-z0-9-]+$/.test(demo.id), 'id').toBe(true);
	}
	// example
	const ex = stepsOf(demo, demo.example, 'en');
	expect(ex.length, 'example steps').toBeGreaterThanOrEqual(opts.minSteps ?? 6);
	expect(ex.length, 'example steps').toBeLessThanOrEqual(opts.maxSteps ?? 80);
	// format/parse round trip of the example and random inputs, messages fully formatted, lines valid
	const inputs: I[] = [demo.example];
	const rnd = seeded(7);
	for (let k = 0; k < (opts.randomRuns ?? 25); k++) inputs.push(demo.random(rnd));
	const codeLines = demo.code.split('\n').length;
	for (const input of inputs) {
		const back = demo.parse(demo.format(input));
		expect(back.ok, `round trip ${JSON.stringify(demo.format(input))}`).toBe(true);
		if (back.ok) expect(back.value).toEqual(input);
		for (const lang of langs) {
			for (const s of stepsOf(demo, input, lang)) {
				const tpl = demo.messages[lang][s.msg];
				expect(tpl, `${lang}:${s.msg}`).toBeTruthy();
				expect(format(tpl, { ...s.vars, ...s.args }), `${lang}:${s.msg}`).not.toMatch(LEFTOVER);
				if (s.line !== undefined) {
					expect(s.line, `line for ${s.msg}`).toBeGreaterThan(0);
					expect(s.line, `line for ${s.msg}`).toBeLessThanOrEqual(codeLines);
				}
			}
		}
	}
	// share hash
	const raw = demo.format(demo.example);
	const hash = encodeHash(demo.id, fieldParts(demo.fields, raw), 5);
	const got = decodeHash(hash, demo.id);
	expect(got?.step).toBe(5);
	expect(partsToFields(demo.fields, got?.parts ?? null)).toEqual(raw);
	expect(decodeHash(hash, 'other')).toBe(null);
}

/** Every error key a parse may return must have text in both languages. */
export function checkErrors<I, F>(expect: Expect, demo: EngineDemo<I, F>, bad: Record<string, string>[]) {
	for (const raw of bad) {
		const r = demo.parse(raw);
		expect(r.ok, `should reject ${JSON.stringify(raw)}`).toBe(false);
		if (!r.ok) {
			expect(demo.errors.en[r.error], r.error).toBeTruthy();
			expect(demo.errors.vi[r.error], r.error).toBeTruthy();
		}
	}
}
