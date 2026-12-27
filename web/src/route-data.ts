/**
 * Starlight route middleware: topic pages that carry the "From official contests" block (contests/ContestLinks.astro,
 * rendered by the Footer override, so it is not a heading of the MDX file) get an entry for it in "On this page".
 */
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { CONTEST_BLOCK, contestRefsOfPage } from './lib/contests';

export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	if (!route.toc || !contestRefsOfPage(route.id).length) return;
	const lang = route.locale === 'vi' ? 'vi' : 'en';
	route.toc.items.push({ depth: 2, slug: CONTEST_BLOCK.id, text: CONTEST_BLOCK.title[lang], children: [] });
});
