import { describe, expect, it } from 'vitest';
import { FUN_MODE_HEAD_SCRIPT, FUN_MODE_KEY, funModeOn } from './fun-mode';

describe('fun mode', () => {
	it('is on unless explicitly stored off', () => {
		expect(funModeOn(null)).toBe(true);
		expect(funModeOn('on')).toBe(true);
		expect(funModeOn('off')).toBe(false);
	});
	it('head script sets data-fun="off" from storage', () => {
		const attrs: Record<string, string> = {};
		const g = globalThis as unknown as Record<string, unknown>;
		const saved = { localStorage: g.localStorage, document: g.document };
		g.localStorage = { getItem: (k: string) => (k === FUN_MODE_KEY ? 'off' : null) };
		g.document = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } };
		try {
			new Function(FUN_MODE_HEAD_SCRIPT)();
		} finally {
			g.localStorage = saved.localStorage;
			g.document = saved.document;
		}
		expect(attrs['data-fun']).toBe('off');
	});
});

import { readFileSync } from 'node:fs';
import { describe as describeConfig, it as itConfig, expect as expectConfig } from 'vitest';
import { FUN_MODE_HEAD_SCRIPT as HEAD_SCRIPT } from './fun-mode';

describeConfig('astro.config head script', () => {
	itConfig('matches FUN_MODE_HEAD_SCRIPT', () => {
		const config = readFileSync(new URL('../../../../astro.config.mjs', import.meta.url), 'utf8');
		expectConfig(config).toContain(JSON.stringify(HEAD_SCRIPT));
	});
});
