/**
 * Markdown with $math$ in a data file (statement summaries, one-line blurbs) rendered at build time like page text:
 * the KaTeX settings of the pages, and punctuation kept on the line of its formula (rehype-katex-nowrap.mjs).
 */
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import rehypeKatexNowrap from './rehype-katex-nowrap.mjs';

const pipeline = unified().use(remarkParse).use(remarkMath).use(remarkRehype).use(rehypeKatex, { strict: 'ignore' }).use(rehypeKatexNowrap).use(rehypeStringify);

/** HTML of a text with paragraphs, lists or code. */
export const markdownBlock = (text: string): string => String(pipeline.processSync(text));

/** HTML of one paragraph without its <p>, to stand inside a line. */
export const markdownInline = (text: string): string => markdownBlock(text).trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1');
