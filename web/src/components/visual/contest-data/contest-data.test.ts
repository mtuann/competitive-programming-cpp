import { describe, expect, it } from 'vitest';
import wf from '../../../../../data/contests/icpc-wf.json';
import apc from '../../../../../data/contests/apc.json';
import ioi from '../../../../../data/contests/ioi.json';
import cses from '../../../../../data/cses-index.json';
import repo from '../../../../../data/problem-catalog.json';
import levels from '../../../lib/levels.json';
import {
	balloonWall,
	csesMosaic,
	csesTaskOfFinderId,
	dec,
	fillPath,
	ioiSkyline,
	repoCsesCodes,
	solvedCsesTasks,
	tileXY,
	type ContestFile,
	type CsesIndex,
} from './contest-data';

describe('balloon wall', () => {
	const W = balloonWall(wf as unknown as ContestFile);
	it('has one row per WF with a scoreboard; 2010 and 2011 have none', () => {
		expect(W.missing).toEqual(['WF 2011', 'WF 2010']);
		expect(W.rows.length).toBe((wf as unknown as ContestFile).editions.length - 2);
		expect(W.rows[0].name).toBe('WF 2025');
		// the three World Finals held in 2024 stay separate rows, named by their season
		expect(W.rows.filter((r) => r.key.startsWith('2024')).map((r) => r.name)).toEqual(['WF 2024', 'WF 2023', 'WF 2022']);
	});
	it('counts and shares match the data', () => {
		const r2025 = W.rows.find((r) => r.key === '2025')!;
		expect(r2025.teams).toBe(139);
		expect(r2025.balloons.map((b) => b.letter).join('')).toBe('ABCDEFGHIJKL');
		const c = r2025.balloons.find((b) => b.letter === 'C')!;
		expect(c.solved).toBe(0);
		expect(c.share).toBe(0);
		const d = r2025.balloons.find((b) => b.letter === 'D')!;
		expect(d.share).toBeCloseTo(138 / 139);
		// the 46th WF is lettered P-Z
		expect(W.rows.find((r) => r.key === '2024a')!.balloons[0].letter).toBe('P');
		const every = W.rows.flatMap((r) => r.balloons);
		expect(W.problems).toBe(every.length);
		expect(W.unsolved).toBe(every.filter((b) => b.solved === 0).length);
		expect(W.unsolved).toBeGreaterThan(0);
		for (const b of every) expect(b.share).toBeGreaterThanOrEqual(0);
	});
	it('APC: three years, every problem has a count', () => {
		const A = balloonWall(apc as unknown as ContestFile);
		expect(A.rows.map((r) => r.name)).toEqual(['APC 2026', 'APC 2025', 'APC 2024']);
		expect(A.missing).toEqual([]);
		expect(A.problems).toBe((apc as unknown as ContestFile).problems.length);
	});
});

describe('balloon fill path', () => {
	it('empty, full and half', () => {
		expect(fillPath(18, 16, 10, 0)).toBe('');
		expect(fillPath(18, 16, 10, 1)).toContain('A10 10 0 1 0 28 16');
		// half: the chord is the horizontal diameter, the small arc flag is 0
		expect(fillPath(18, 16, 10, 0.5)).toBe('M8 16A10 10 0 0 0 28 16Z');
		// more than half uses the large arc
		expect(fillPath(18, 16, 10, 0.9)).toMatch(/A10 10 0 1 0/);
		// the level sits at the right height: 25% of 20 from the bottom (y = 26) is y = 21
		expect(fillPath(18, 16, 10, 0.25)).toMatch(/^M\S+ 21A/);
	});
});

describe('IOI skyline', () => {
	const S = ioiSkyline(ioi as unknown as ContestFile);
	it('every year 2010-2026, every task with an average', () => {
		expect(S.years.map((y) => y.year)).toEqual(Array.from({ length: 17 }, (_, i) => 2010 + i));
		expect(S.missing).toEqual([]);
		expect(S.tasks).toBe((ioi as unknown as ContestFile).problems.length);
		expect(S.years[0].tasks.length).toBe(8);
	});
	it('easiest and hardest of each year and overall', () => {
		const y2021 = S.years.find((y) => y.year === 2021)!;
		expect(y2021.easiest.name).toBe('Mutating DNA');
		expect(y2021.hardest.name).toBe('Bit Shift Registers');
		expect(y2021.tasks.filter((t) => t.mark === 'easy')).toHaveLength(1);
		expect(S.hardest.year).toBe(2024);
		expect(S.hardest.task.name).toBe('Hieroglyphs');
		expect(S.easiest.task.name).toBe('Mutating DNA');
		for (const y of S.years) for (const t of y.tasks) expect(t.avg).toBeGreaterThanOrEqual(y.hardest.avg);
	});
	it('tasks are in contest order', () => {
		for (const y of S.years) expect(y.tasks.map((t) => t.number)).toEqual([...y.tasks.map((t) => t.number)].sort((a, b) => a - b));
	});
	it('decimals follow the language', () => {
		expect(dec(93.42, 'en')).toBe('93.4');
		expect(dec(93.42, 'vi')).toBe('93,4');
	});
});

describe('CSES mosaic', () => {
	const M = csesMosaic(cses as unknown as CsesIndex, levels.areaOrder);
	it('all tasks, in their sections, in the index order', () => {
		expect(M.total).toBe(cses.total);
		expect(M.sections.map((s) => s.name)).toEqual(cses.sections.map((s) => s.name));
		for (const s of M.sections) expect(s.tiles.length).toBe(cses.sections.find((x) => x.name === s.name)!.total);
		expect(M.notes).toBe(cses.counts.solved);
		expect(M.sections[0].tiles[0].id).toBe(1068);
	});
	it('every tile has a known area; areas are in area order', () => {
		for (const s of M.sections) for (const t of s.tiles) expect(levels.areaOrder).toContain(t.area);
		const order = M.areas.map((a) => levels.areaOrder.indexOf(a.area));
		expect(order).toEqual([...order].sort((a, b) => a - b));
		expect(M.areas.reduce((s, a) => s + a.count, 0)).toBe(M.total);
	});
	it('tile positions', () => {
		expect(tileXY(0, 10, 12, 3)).toEqual({ x: 0, y: 0 });
		expect(tileXY(11, 10, 12, 3)).toEqual({ x: 15, y: 15 });
	});
	it('reader progress: Finder ids map to CSES tasks', () => {
		const codes = repoCsesCodes(repo as { code: string; judge_url?: string | null }[]);
		expect(codes.HAMMINGDISTANCE).toBe(2136);
		expect(csesTaskOfFinderId('r:HAMMINGDISTANCE', codes)).toBe(2136);
		expect(csesTaskOfFinderId('x:advanced/algorithm-engineering|Robot Path|https://cses.fi/problemset/task/1742', codes)).toBe(1742);
		expect(csesTaskOfFinderId('x:graphs/lca|Other|https://codeforces.com/problemset/problem/1/A', codes)).toBeUndefined();
		const mine = solvedCsesTasks(
			{
				'r:HAMMINGDISTANCE': 'reviewed',
				'x:a|b|https://cses.fi/problemset/task/1742': 'solved',
				'x:a|c|https://cses.fi/problemset/task/1068': 'attempted',
			},
			codes,
		);
		expect([...mine].sort()).toEqual([1742, 2136]);
	});
});
