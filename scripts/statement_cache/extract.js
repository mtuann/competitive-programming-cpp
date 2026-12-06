async (id) => {
  const root = document.querySelector('.problem-statement, #problem-body, .content-description, #content-body');
  if (!root) return 'NO STATEMENT on ' + location.href;
  const html = '<!-- source: ' + location.href + ' -->\n' + root.outerHTML;
  const el = root.cloneNode(true);
  el.querySelectorAll('.MathJax_Preview, .MathJax, .MathJax_Display, .MathJax_SVG, .MathJax_CHTML, mjx-container, .katex-mathml + .katex-html').forEach(n => n.remove());
  el.querySelectorAll('script[type^="math/tex"]').forEach(s => {
    const d = s.type.includes('mode=display');
    s.replaceWith(document.createTextNode(d ? `\n$$${s.textContent}$$\n` : `$${s.textContent}$`));
  });
  const tex = k => { const a = k.querySelector('annotation[encoding="application/x-tex"]'); return a ? a.textContent : k.textContent; };
  el.querySelectorAll('.katex-display').forEach(k => k.replaceWith(document.createTextNode(`\n$$${tex(k)}$$\n`)));
  el.querySelectorAll('.katex').forEach(k => k.replaceWith(document.createTextNode(`$${tex(k)}$`)));
  el.querySelectorAll('sup').forEach(s => s.replaceWith(document.createTextNode(`^{${s.textContent}}`)));
  el.querySelectorAll('sub').forEach(s => s.replaceWith(document.createTextNode(`_{${s.textContent}}`)));
  const imgs = [];
  el.querySelectorAll('img').forEach((im, i) => {
    const ext = (im.src.split('?')[0].match(/\.(png|jpe?g|gif|svg|webp)$/i) || ['.png'])[0].toLowerCase();
    const name = `img-${i + 1}${ext}`;
    imgs.push({ name, src: im.src, alt: im.alt || '' });
    im.replaceWith(document.createTextNode(`![${(im.alt || '').replace(/\n/g, ' ')}](${name})`));
  });
  el.querySelectorAll('pre').forEach(p => {
    p.querySelectorAll('div').forEach(d => d.append('\n'));
    p.replaceWith(document.createTextNode('\n```\n' + p.textContent.replace(/\n+$/, '') + '\n```\n'));
  });
  el.querySelectorAll('.section-title, h2, h3, h4').forEach(t => t.replaceWith(document.createTextNode('\n### ' + t.textContent.trim() + '\n')));
  el.querySelectorAll('.header .title, .title').forEach(t => t.replaceWith(document.createTextNode('# ' + t.textContent.trim() + '\n')));
  el.style.position = 'absolute'; el.style.left = '-99999px';
  document.body.appendChild(el);
  const md = `<!-- source: ${location.href} -->\n\n` + el.innerText.replace(/\n{3,}/g, '\n\n');
  el.remove();
  for (const im of imgs) {
    try {
      const b = await (await fetch(im.src)).blob();
      im.data = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); });
    } catch (e) { im.error = String(e); }
  }
  const all = JSON.parse(localStorage.getItem('cpx') || '{}');
  all[id] = { md, html, imgs };
  localStorage.setItem('cpx', JSON.stringify(all));
  return `${id}: md ${md.length}, html ${html.length}, imgs ${imgs.length} ${imgs.map(i => i.error ? 'ERR' : 'ok').join(',')}`;
}
