import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

/** Extra front matter for curriculum pages. Every field is optional so plain docs pages still validate. */
const curriculum = z.object({
	/** Curriculum level 0-5, see README "Curriculum Map By Level". */
	level: z.number().int().min(0).max(5).optional(),
	difficulty: z.enum(['intro', 'core', 'advanced', 'expert']).optional(),
	/** Slugs of pages the reader should know first, e.g. "topics/foundations/patterns/prefix-sums". */
	prerequisites: z.array(z.string()).optional(),
	estimatedMinutes: z.number().int().positive().optional(),
	/** Repo-relative paths of templates this page teaches, e.g. "templates/data-structures/fenwick-point-prefix.cpp". */
	templates: z.array(z.string()).optional(),
	/**
	 * Content review bookkeeping (English pages). Absent = not reviewed yet against
	 * docs/authoring/topic-review-standard. `scripts/review_status.py` lists what is left.
	 */
	review: z
		.object({
			status: z.enum(['in-review', 'reviewed']),
			/** ISO date of the last full review. */
			date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
			/** Short notes: what was checked or changed, open questions for the teacher. */
			notes: z.string().optional(),
		})
		.optional(),
	/** Translation bookkeeping, only on non-English pages. */
	translation: z
		.object({
			/** sha256 (first 12 hex chars) of the English source this translation was made from. */
			sourceHash: z.string(),
			status: z.enum(['draft', 'reviewed']),
		})
		.optional(),
});

/** UI strings used by our own components; values live in src/content/i18n/{en,vi}.json. */
const uiStrings = z.object({
	'cp.meta.level': z.string(),
	'cp.meta.minutes': z.string(),
	'cp.meta.prerequisites': z.string(),
	'cp.meta.difficulty.intro': z.string(),
	'cp.meta.difficulty.core': z.string(),
	'cp.meta.difficulty.advanced': z.string(),
	'cp.meta.difficulty.expert': z.string(),
	'cp.hint': z.string(),
	'cp.solution': z.string(),
	'cp.teacherNote': z.string(),
	'cp.problems': z.string(),
	'cp.viewOnGitHub': z.string(),
	'cp.translation.draft': z.string(),
	'cp.translation.outdated': z.string(),
	'cp.vizPending': z.string(),
	'cp.review.reviewed': z.string(),
	'cp.review.title': z.string(),
});

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: curriculum }) }),
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend: uiStrings.partial() }) }),
};
