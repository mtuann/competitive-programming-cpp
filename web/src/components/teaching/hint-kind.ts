/**
 * Whether a Hint title marks a self-check answer: "Answer", "Answers",
 * "Check 1", "Check your answer" (EN); "Đáp án", "Kiểm tra 2", "Kiểm tra câu 3" (VI).
 */
const ANSWER_TITLE = /^(answers?|check|đáp án|kiểm tra)(\s|$)/iu;

export function isAnswerTitle(title: string | undefined): boolean {
	return title !== undefined && ANSWER_TITLE.test(title.normalize('NFC').trim());
}
