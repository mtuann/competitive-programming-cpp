// Usage: node katex_check.mjs <statement folder> [...]  -> lists formulas in statement.md that KaTeX cannot render
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire('/Users/mitu/Desktop/work/projects/competitive-programming-cpp/web/package.json');
const katex = require('katex'); let bad = 0, n = 0;
for (const dir of process.argv.slice(2)) {
  let t = fs.readFileSync(path.join(dir, 'statement.md'), 'utf8').replace(/```[\s\S]*?```/g, '');
  const forms = [];
  for (const l of t.split('\n')) { if (l.trim().startsWith('$$')) { forms.push([l.trim().replace(/^\$\$|\$\$$/g, ''), true]); continue; }
    if ((l.match(/\$/g) || []).length % 2) { console.log(dir, 'ODD $ on line:', l.slice(0, 80)); bad++; }
    for (const m of l.matchAll(/(?<!\$)\$([^$\n]+)\$(?!\$)/g)) forms.push([m[1], false]); }
  for (const [f, d] of forms) { n++; try { katex.renderToString(f, { throwOnError: true, displayMode: d, strict: 'ignore' }); } catch (e) { bad++; console.log(dir, 'BAD:', f.slice(0, 80), '::', e.message.slice(0, 80)); } }
}
console.log(`checked ${n} formulas, ${bad} problems`);
