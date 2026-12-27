import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import sidebar from '../sidebar.json';
import { topicLadders } from '../lib/topic-ladders';

/** Static file read by the Problem Finder page (finder/load.ts). */
export const GET: APIRoute = async () => {
	const docs = await getCollection('docs');
	const vi = new Map(docs.filter((d) => d.id.startsWith('vi/topics/')).map((d) => [d.id.slice(3), d.data.title]));
	const pages = docs
		.filter((d) => d.id.startsWith('topics/'))
		.map((d) => ({ route: d.id, level: d.data.level, en: d.data.title, vi: vi.get(d.id), body: d.body ?? '' }));
	return new Response(JSON.stringify(topicLadders(pages, sidebar)), { headers: { 'Content-Type': 'application/json' } });
};
