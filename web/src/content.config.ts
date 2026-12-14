import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { MAX_LEVEL, MIN_LEVEL } from './lib/levels';
import pageStructure from './lib/page-structure.json';

const PAGE_TYPES = Object.keys(pageStructure.pageTypes) as [string, ...string[]];

/** Extra front matter for curriculum pages. Every field is optional so plain docs pages still validate. */
const curriculum = z.object({
	/** Curriculum level 0-4, defined once in src/lib/levels.json (README "Curriculum Map By Level"). */
	level: z.number().int().min(MIN_LEVEL).max(MAX_LEVEL).optional(),
	difficulty: z.enum(['intro', 'core', 'advanced', 'expert']).optional(),
	/**
	 * Slugs of pages the reader must know first, e.g. "topics/foundations/patterns/prefix-sums".
	 * Only true prerequisites: same or lower level, no cycles (checked by scripts/lint_topics.py).
	 */
	prerequisites: z.array(z.string()).optional(),
	/** Slugs of related pages (siblings, follow-ups, alternatives); shown as "Related", never used for ordering. */
	related: z.array(z.string()).optional(),
	/**
	 * Page type (docs/authoring/topic-review-standard): decides which canonical H2 sections are required.
	 * Defined in src/lib/page-structure.json and checked by scripts/lint_topics.py.
	 */
	pageType: z.enum(PAGE_TYPES).optional(),
	/** Minutes for the core route (reading + exercises of the core layer), at about 130 words per minute. */
	estimatedMinutes: z.number().int().positive().optional(),
	/** Minutes for the whole page, core plus Going Deeper. */
	fullMinutes: z.number().int().positive().optional(),
	/** Repo-relative paths of templates this page teaches, e.g. "templates/data-structures/fenwick-point-prefix.cpp". */
	templates: z.array(z.string()).optional(),
	/** Learning-path pages (practice/paths/*): who the path is for, one clause starting lowercase; shown by <HubPages>. */
	forYouIf: z.string().optional(),
	/** Learning-path pages: how long the path takes, e.g. "6-12 months"; shown by <HubPages>. */
	takesAbout: z.string().optional(),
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
			/** draft: not checked yet (a notice is shown); checked: compared line by line with the English page by a
			 *  review pass (glossary, accuracy, formulas, code), no notice; reviewed: read and approved by the teacher. */
			status: z.enum(['draft', 'checked', 'reviewed']),
		})
		.optional(),
});

/** UI strings used by our own components; values live in src/content/i18n/{en,vi}.json. */
const uiStrings = z.object({
	'cp.meta.level': z.string(),
	'cp.meta.minutes': z.string(),
	'cp.meta.minutesCore': z.string(),
	'cp.meta.minutesFull': z.string(),
	'cp.problem.note': z.string(),
	'cp.problem.summary': z.string(),
	'cp.problem.unverified': z.string(),
	'cp.problem.unverifiedTitle': z.string(),
	'cp.meta.prerequisites': z.string(),
	'cp.meta.related': z.string(),
	'cp.meta.difficulty.intro': z.string(),
	'cp.meta.difficulty.core': z.string(),
	'cp.meta.difficulty.advanced': z.string(),
	'cp.meta.difficulty.expert': z.string(),
	'cp.hint': z.string(),
	'cp.solution': z.string(),
	'cp.teacherNote': z.string(),
	'cp.problems': z.string(),
	'cp.viewOnGitHub': z.string(),
	'cp.solutionCode': z.string(),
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
