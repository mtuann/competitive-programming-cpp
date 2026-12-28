import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUGS, BUG_IDS, SEVERITY_LABEL, codeParts, isBugId, zooHref } from './bugs';
import { badgesIn, spotsByBug, stripCode, zooOrder } from './bug-spots';

const LANGS = ['en', 'vi'] as const;

describe('bug zoo data', () => {
	it('has one entry per id and nothing else', () => {
		expect(Object.keys(BUGS).sort()).toEqual([...BUG_IDS].sort());
		expect(new Set(BUG_IDS).size).toBe(BUG_IDS.length);
	});

	it.each(BUG_IDS)('%s has every text in both languages', (id) => {
		const b = BUGS[id];
		for (const field of [b.name, b.habitat, b.tame]) {
			for (const lang of LANGS) {
				expect(field[lang], `${id} ${lang}`).toBeTruthy();
				expect(field[lang].trim()).toBe(field[lang]);
				// code spans must be closed
				expect(codeParts(field[lang]).length % 2, `${id} ${lang} backticks`).toBe(1);
			}
			// written in Vietnamese, not copied from English
			expect(field.vi, `${id} vi`).not.toBe(field.en);
		}
		expect(b.color).toMatch(/^#[0-9a-f]{6}$/i);
		expect([1, 2, 3]).toContain(b.severity);
		expect(b.verdicts.length).toBeGreaterThan(0);
		expect(SEVERITY_LABEL[b.severity].vi).toBeTruthy();
	});

	it('every creature has a drawing in BugArt', () => {
		const art = readFileSync(new URL('./BugArt.svelte', import.meta.url), 'utf8');
		for (const id of BUG_IDS) expect(art, id).toContain(`id === '${id}'`);
	});

	it('names are unique per language', () => {
		for (const lang of LANGS) {
			const names = BUG_IDS.map((id) => BUGS[id].name[lang]);
			expect(new Set(names).size).toBe(names.length);
		}
	});

	it('links to the zoo in the page language', () => {
		expect(zooHref('/cp/', 'overflow', 'en')).toBe('/cp/docs/bug-zoo/#bug-overflow');
		expect(zooHref('/cp', 'tie', 'vi')).toBe('/cp/vi/docs/bug-zoo/#bug-tie');
		expect(isBugId('overflow')).toBe(true);
		expect(isBugId('nope')).toBe(false);
	});
});

describe('spotted-on scan', () => {
	it('finds badges with any quote style and ignores code', () => {
		const body = [
			'**1. Overflow.** <BugBadge bug="overflow" />',
			"<BugBadge lang='vi' bug='tie'/>",
			'<BugBadge bug={"lazy"} />',
			'Inline `<BugBadge bug="float" />` is an example.',
			'```mdx',
			'<BugBadge bug="slow-io" />',
			'```',
			'<BugBadge bug="overflow" /> <BugBadge bug="ghost" />',
		].join('\n');
		expect(stripCode(body)).not.toContain('slow-io');
		expect(badgesIn(body)).toEqual({ bugs: ['overflow', 'tie', 'lazy'], unknown: ['ghost'] });
	});

	it('keeps the badges between two code blocks that follow blank lines', () => {
		const body = ['Text', '', '```cpp', 'int a;', '```', 'Prose <BugBadge bug="overflow" />', '', '```cpp', 'int b;', '```', '', '  ~~~', '<BugBadge bug="tie" />', '  ~~~'].join('\n');
		expect(badgesIn(body)).toEqual({ bugs: ['overflow'], unknown: [] });
		expect(stripCode(body)).not.toMatch(/int [ab]/);
	});

	it('orders the zoo by the number of pages, ties by id order', () => {
		const pages = [
			{ id: 'topics/a', title: 'A', body: '<BugBadge bug="tie" /> <BugBadge bug="float" />' },
			{ id: 'topics/b', title: 'B', body: '<BugBadge bug="float" />' },
		];
		const order = zooOrder(spotsByBug(pages, 'en', '/cp/'));
		expect(order.slice(0, 3)).toEqual(['float', 'tie', 'overflow']);
		expect([...order].sort()).toEqual([...BUG_IDS].sort());
	});

	it('builds per-language lists, skips the zoo and authoring pages, falls back to English badges', () => {
		const pages = [
			{ id: 'topics/a', title: 'Alpha', body: '<BugBadge bug="overflow" />' },
			{ id: 'topics/b', title: 'Beta', body: '<BugBadge bug="overflow" /> <BugBadge bug="tie" />' },
			{ id: 'vi/topics/b', title: 'Bê', body: '<BugBadge bug="tie" />' },
			{ id: 'vi/topics/a', title: 'An', body: 'chưa có huy hiệu' },
			{ id: 'topics/d', title: 'Draft', body: '<BugBadge bug="tie" />', draft: true },
			{ id: 'docs/bug-zoo', title: 'Zoo', body: '<BugBadge bug="tie" />' },
			{ id: 'docs/authoring/visual-mascot-zoo', title: 'Preview', body: '<BugBadge bug="tie" />' },
		];
		const en = spotsByBug(pages, 'en', '/cp/');
		expect(en.overflow.map((s) => s.href)).toEqual(['/cp/topics/a/', '/cp/topics/b/']);
		expect(en.tie.map((s) => s.title)).toEqual(['Beta']);
		expect(en.float).toEqual([]);
		const vi = spotsByBug(pages, 'vi', '/cp/');
		// topics/b has its own VI badges (tie only); topics/a has none, so the EN badges are used
		expect(vi.overflow.map((s) => s.href)).toEqual(['/cp/vi/topics/a/']);
		expect(vi.tie.map((s) => [s.title, s.href])).toEqual([['Bê', '/cp/vi/topics/b/']]);
	});
});
