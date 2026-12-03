/**
 * Official contest tasks for the Problem Finder, flattened from data/contests/<key>.json.
 * The Finder loads this module with a dynamic import, so it ships as its own chunk, fetched only by the Finder.
 * Only the `editions` and `problems` keys of each file are imported (the rest is tree-shaken).
 */
import { CONTEST_SERIES, flattenContest, type ContestFile, type ContestRow } from './finder';

const problems = import.meta.glob<ContestFile['problems']>('../../../../data/contests/*.json', { eager: true, import: 'problems' });
const editions = import.meta.glob<ContestFile['editions']>('../../../../data/contests/*.json', { eager: true, import: 'editions' });

const fileOf = (key: string) => `../../../../data/contests/${key}.json`;

export const CONTEST_ROWS: ContestRow[] = CONTEST_SERIES.flatMap((s) => {
	const path = fileOf(s.key);
	return problems[path] && editions[path] ? flattenContest(s, { problems: problems[path], editions: editions[path] }) : [];
});
