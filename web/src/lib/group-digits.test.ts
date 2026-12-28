import { describe, expect, it } from 'vitest';
import { groupDigits } from './group-digits';

describe('groupDigits', () => {
	it('groups by three with a no-break space', () => {
		expect(groupDigits(10485760)).toBe('10\u00a0485\u00a0760');
		expect(groupDigits(200080008n)).toBe('200\u00a0080\u00a0008');
	});
	it('leaves short numbers alone and keeps the sign', () => {
		expect(groupDigits(999)).toBe('999');
		expect(groupDigits(-1000)).toBe('-1\u00a0000');
	});
});
