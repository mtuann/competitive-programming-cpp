import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VERDICTS, VERDICT_INFO, inlineCode, parseVerdict, speckleMask } from './verdicts';

describe('verdicts', () => {
	it('parses codes and common spellings', () => {
		for (const v of VERDICTS) expect(parseVerdict(v.toLowerCase())).toBe(v);
		expect(parseVerdict('partial')).toBe('PC');
		expect(parseVerdict('Presentation Error')).toBe('PE');
		expect(parseVerdict('RTE')).toBe('RE');
		expect(parseVerdict('Accepted')).toBe('AC');
		expect(() => parseVerdict('XYZ')).toThrow(/unknown verdict/);
	});
	it('every verdict has EN and VI text, three checks each, and balanced code spans', () => {
		for (const v of VERDICTS) {
			const i = VERDICT_INFO[v];
			for (const lang of ['en', 'vi'] as const) {
				expect(i.name[lang].length).toBeGreaterThan(1);
				expect(i.means[lang].length).toBeGreaterThan(10);
				expect(i.check[lang]).toHaveLength(3);
				for (const t of [i.means[lang], ...i.check[lang]]) expect((t.match(/`/g) ?? []).length % 2, t).toBe(0);
			}
		}
	});
	it('inlineCode escapes HTML and makes code spans', () => {
		expect(inlineCode('use `a < b` & go')).toBe('use <code>a &lt; b</code> &amp; go');
	});
	it('the speckle mask is deterministic and a data URI', () => {
		expect(speckleMask(3)).toBe(speckleMask(3));
		expect(speckleMask(3)).not.toBe(speckleMask(4));
		expect(speckleMask(3).startsWith('url("data:image/svg+xml,')).toBe(true);
	});
	it('VerdictStamp.astro inlines speckleMask(7) (regenerate it there if the generator changes)', () => {
		const css = readFileSync(new URL('./VerdictStamp.astro', import.meta.url), 'utf8');
		expect(css).toContain(`--vs-grain: ${speckleMask(7)};`);
	});
});
