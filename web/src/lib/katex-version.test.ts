import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

// The site loads katex/dist/katex.min.css (astro.config.mjs customCss) but rehype-katex renders the HTML with
// its own KaTeX. KaTeX 0.19 renamed its CSS classes (.base -> .katex-base, ...), so a CSS/renderer mismatch
// silently breaks inline math layout. Keep the two versions equal.
const require = createRequire(import.meta.url);

describe('KaTeX', () => {
	it('CSS package matches the version rehype-katex renders with', () => {
		const css: string = require('katex/package.json').version;
		const rehypeKatexDir = require.resolve('rehype-katex').replace(/\/lib\/.*$|\/index\.js$/, '');
		const renderer: string = createRequire(`${rehypeKatexDir}/package.json`)('katex/package.json').version;
		expect(css).toBe(renderer);
	});
});
