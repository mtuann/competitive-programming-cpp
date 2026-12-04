// Compile every MDX page once and report every parse error, and every {expression} that reads an undeclared name
// (for example a_{d-1} outside math), and every {expression} written inside $math$ (KaTeX would print it as text),
// with file, line and column.
//
// Why: `astro build` stops at the first MDX error, and `astro dev` compiles a page only when someone opens it,
// so a bare `<=`, `<-` or an unclosed `{` in prose can sit unnoticed until a full build. This check finds all of
// them in one pass (about 20 s for ~1100 pages).
//
// Usage (from web/): npm run check:mdx
// Exit code 1 if any page fails to compile.

import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// @mdx-js/mdx and remark-gfm are dependencies of the Astro integrations; resolve them from there.
const fromMdx = createRequire(path.join(web, 'node_modules/@astrojs/mdx/package.json'));
const fromRemark = createRequire(path.join(web, 'node_modules/@astrojs/markdown-remark/package.json'));
const fromWeb = createRequire(path.join(web, 'package.json'));
const { compile } = await import(fromMdx.resolve('@mdx-js/mdx'));
const remarkGfm = (await import(fromRemark.resolve('remark-gfm'))).default;
const remarkMath = (await import(fromWeb.resolve('remark-math'))).default;

const files = [];
(function walk(dir) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p);
		else if (p.endsWith('.mdx')) files.push(p);
	}
})(path.join(web, 'src/content/docs'));

// Names that MDX content can use without declaring them.
const GLOBALS = new Set(['Math', 'String', 'Number', 'JSON', 'Array', 'Object', 'Boolean', 'Date', 'BigInt', 'Set',
	'Map', 'Infinity', 'NaN', 'undefined', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'console', 'props', 'Intl']);

// Identifiers an estree node reads without declaring them (enough for the expressions used in pages).
function freeNames(node, bound, out) {
	if (!node || typeof node !== 'object') return;
	if (Array.isArray(node)) { for (const n of node) freeNames(n, bound, out); return; }
	switch (node.type) {
		case 'Identifier': if (!bound.has(node.name)) out.add(node.name); return;
		case 'MemberExpression':
			freeNames(node.object, bound, out); if (node.computed) freeNames(node.property, bound, out); return;
		case 'Property':
			if (node.computed) freeNames(node.key, bound, out); freeNames(node.value, bound, out); return;
		case 'ArrowFunctionExpression': case 'FunctionExpression': case 'FunctionDeclaration': {
			const inner = new Set(bound); for (const p of node.params) patternNames(p, inner);
			if (node.id) inner.add(node.id.name);
			freeNames(node.body, inner, out); return;
		}
		case 'VariableDeclarator': patternNames(node.id, bound); freeNames(node.init, bound, out); return;
		case 'JSXIdentifier': case 'JSXAttribute':
			if (node.type === 'JSXAttribute') freeNames(node.value, bound, out); return;
		case 'JSXMemberExpression': return;
	}
	for (const [k, v] of Object.entries(node)) {
		if (k === 'type' || k === 'loc' || k === 'range' || k === 'start' || k === 'end') continue;
		if (v && typeof v === 'object') freeNames(v, bound, out);
	}
}
function patternNames(p, set) {
	if (!p) return;
	if (p.type === 'Identifier') set.add(p.name);
	else if (p.type === 'ObjectPattern') for (const q of p.properties) patternNames(q.type === 'RestElement' ? q.argument : q.value, set);
	else if (p.type === 'ArrayPattern') for (const q of p.elements) patternNames(q, set);
	else if (p.type === 'AssignmentPattern') patternNames(p.left, set);
	else if (p.type === 'RestElement') patternNames(p.argument, set);
}
function declaredNames(esm, set) {
	for (const st of esm.body) {
		const d = st.type.startsWith('Export') && st.declaration ? st.declaration : st;
		if (d.type === 'ImportDeclaration') for (const s of d.specifiers) set.add(s.local.name);
		else if (d.type === 'VariableDeclaration') for (const v of d.declarations) patternNames(v.id, set);
		else if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) set.add(d.id.name);
	}
}
// remark plugin: report expressions in the page that read an undeclared name (a runtime ReferenceError at build).
function undeclaredExpressions(problems) {
	return () => (tree) => {
		const declared = new Set(GLOBALS); const exprs = []; const mathNodes = [];
		(function walk(n) {
			if (n.type === 'mdxjsEsm' && n.data?.estree) declaredNames(n.data.estree, declared);
			if (n.type === 'inlineMath' || n.type === 'math') mathNodes.push(n);
			if ((n.type === 'mdxTextExpression' || n.type === 'mdxFlowExpression') && n.data?.estree) exprs.push(n);
			if (n.type === 'mdxJsxFlowElement' || n.type === 'mdxJsxTextElement')
				for (const a of n.attributes || []) {
					if (a.type === 'mdxJsxExpressionAttribute' && a.data?.estree) exprs.push({ ...a, position: n.position });
					else if (a.value && typeof a.value === 'object' && a.value.data?.estree) exprs.push({ ...a.value, position: n.position });
				}
			for (const c of n.children || []) walk(c);
		})(tree);
		// {expr} inside $math$ is not evaluated: KaTeX prints the source text ("= {sc.total}") instead of the number.
		// A tab inside math is almost always a lost backslash ("\theta" written through a non-raw string gives TAB + "heta").
		for (const m of mathNodes)
			if (m.value.includes('\t'))
				problems.push({ line: m.position?.start.line, column: m.position?.start.column,
					message: 'tab character inside math (a lost backslash such as \\theta or \\tau?)' });
		for (const m of mathNodes)
			for (const hit of m.value.matchAll(/(^|[^A-Za-z_^}\]])\{\s*([A-Za-z_$][\w$]*)\s*[.[(]/g))
				// A brace right after a command, _, ^ or another group is a TeX argument (\frac{F(x)}{2}), not an expression.
				if (declared.has(hit[2]) && !GLOBALS.has(hit[2]))
					problems.push({ line: m.position?.start.line, column: m.position?.start.column,
						message: `{${hit[2]}…} inside math is printed as text, not evaluated; move the expression out of $…$` });
		for (const e of exprs) {
			const free = new Set(); freeNames(e.data.estree.body, new Set(), free);
			const missing = [...free].filter((x) => !declared.has(x));
			if (missing.length) problems.push({ line: e.position?.start.line, column: e.position?.start.column, names: missing });
		}
	};
}

let bad = 0;
for (const file of files.sort()) {
	let src = fs.readFileSync(file, 'utf8');
	// Blank out the frontmatter but keep its line count, so reported line numbers match the file.
	const fm = src.match(/^---\n[\s\S]*?\n---\n/);
	if (fm) src = fm[0].replace(/[^\n]/g, '') + src.slice(fm[0].length);
	// Control characters (BEL, backspace, form feed...) never belong in a page: usually "\a", "\b" or "\f" of a
	// lost backslash (\alpha, \binom, \frac) written through a non-raw string.
	src.split('\n').forEach((text, i) => {
		const c = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.exec(text);
		if (c) {
			bad++;
			console.log(`${path.relative(web, file)}:${i + 1}:${c.index + 1}: control character U+${c[0].charCodeAt(0).toString(16).padStart(4, '0')} (a lost backslash such as \\alpha, \\binom or \\frac?)`);
		}
	});
	try {
		const problems = [];
		await compile(src, { remarkPlugins: [remarkGfm, remarkMath, undeclaredExpressions(problems)] });
		for (const p of problems) {
			bad++;
			console.log(`${path.relative(web, file)}:${p.line ?? '?'}:${p.column ?? '?'}: ${p.message ?? `expression reads undeclared ${p.names.join(', ')} (a ReferenceError when the page renders)`}`);
		}
	} catch (e) {
		bad++;
		const where = `${path.relative(web, file)}:${e.line ?? '?'}:${e.column ?? '?'}`;
		console.log(`${where}: ${String(e.reason || e.message).split('\n')[0]}`);
	}
}
console.log(`check-mdx: ${files.length} files, ${bad} problems`);
if (bad) {
	console.log('Hint: in prose, put comparisons and arrows such as <=, <-, a < b with a digit, or braces in `code` or $math$.');
	process.exit(1);
}
