/** Pure logic of the progress block (MyProgress.svelte): which ladders to continue, pages learned per level. */
import type { TopicLadder } from '../../lib/topic-ladders';
import { computeBelt, type BeltResult } from '../visual/progress-belt/belt';
import { statusOf, type Item } from './finder';
import type { LearnedLog, Status, StatusLog } from './progress';

export interface LadderProgress {
	topic: TopicLadder;
	belt: BeltResult;
}

/** Status of one ladder problem: through its Finder rows, so that a mark on any of them counts. */
function resolver(items: Item[], log: StatusLog): (id: string) => Status | undefined {
	const byId = new Map<string, Item>();
	for (const i of items) for (const id of [i.id, ...i.ids]) if (!byId.has(id)) byId.set(id, i);
	return (id) => {
		const item = byId.get(id);
		return (item ? statusOf(item, log) : log[id]) || undefined;
	};
}

/**
 * Ladders with at least one problem solved or attempted, as `started` (still open; most solved problems first, then in
 * learning order) and `finished` (every problem solved).
 */
export function ladderProgress(topics: TopicLadder[], items: Item[], log: StatusLog): { started: LadderProgress[]; finished: LadderProgress[] } {
	const status = resolver(items, log);
	const touched = topics
		.map((topic): LadderProgress => {
			const own: Record<string, Status> = {};
			for (const [, id] of topic.ladder) {
				const s = status(id);
				if (s) own[id] = s;
			}
			return { topic, belt: computeBelt(topic.ladder.map(([tier, id]) => ({ tier, id })), own) };
		})
		.filter((l) => l.belt.solved + l.belt.attempted > 0);
	return {
		started: touched
			.filter((l) => l.belt.solved < l.belt.total)
			.sort((a, b) => b.belt.solved - a.belt.solved || b.belt.attempted - a.belt.attempted),
		finished: touched.filter((l) => l.belt.solved === l.belt.total),
	};
}

/** Levels with at least one learned topic page: how many of the level's pages are learned. */
export function learnedByLevel(topics: TopicLadder[], learned: LearnedLog): { level: number; learned: number; total: number }[] {
	const levels = [...new Set(topics.map((t) => t.level))].sort((a, b) => a - b);
	return levels
		.map((level) => {
			const pages = topics.filter((t) => t.level === level);
			return { level, learned: pages.filter((t) => learned[t.route]).length, total: pages.length };
		})
		.filter((l) => l.learned > 0);
}
