import { describe, expect, it } from 'vitest';
import { isAnswerTitle } from './hint-kind';

describe('isAnswerTitle', () => {
	it('matches answer titles in EN and VI', () => {
		for (const t of ['Answer', 'Answers', 'Check 1', 'Check 3 and 4', 'Check your answer', 'Đáp án', 'Kiểm tra 2', 'Kiểm tra câu 3', 'Kiểm tra đáp án'])
			expect(isAnswerTitle(t), t).toBe(true);
	});
	it('leaves hints and other titles alone', () => {
		for (const t of [undefined, '', 'Hint 1', 'Subordinates', 'Checkpoint', 'Answering queries', 'Gợi ý 1'])
			expect(isAnswerTitle(t), String(t)).toBe(false);
	});
});
