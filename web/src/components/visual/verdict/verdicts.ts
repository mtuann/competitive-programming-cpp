/**
 * Judge verdicts: code, names, stamp icon, tilt, and the decoder text ("what it usually means", "check these
 * first"). One source for VerdictStamp and VerdictDecoder. Text uses `code` backticks only (rendered as <code>).
 */

export type Lang = 'en' | 'vi';
export type VerdictId = 'AC' | 'WA' | 'TLE' | 'MLE' | 'RE' | 'CE' | 'PE' | 'PC';

export const VERDICTS: VerdictId[] = ['AC', 'WA', 'TLE', 'MLE', 'RE', 'CE', 'PE', 'PC'];

/** Accepts the ids above plus common spellings: "partial", "RTE", "Presentation Error", "accepted", … */
export function parseVerdict(v: string): VerdictId {
	const k = v.trim().toUpperCase().replace(/[\s_-]+/g, ' ');
	const alias: Record<string, VerdictId> = {
		ACCEPTED: 'AC',
		OK: 'AC',
		'WRONG ANSWER': 'WA',
		'TIME LIMIT EXCEEDED': 'TLE',
		TL: 'TLE',
		'MEMORY LIMIT EXCEEDED': 'MLE',
		ML: 'MLE',
		RTE: 'RE',
		'RUNTIME ERROR': 'RE',
		'COMPILATION ERROR': 'CE',
		'COMPILE ERROR': 'CE',
		'PRESENTATION ERROR': 'PE',
		PARTIAL: 'PC',
		'PARTIALLY CORRECT': 'PC',
		PARTIALLY: 'PC',
	};
	if ((VERDICTS as string[]).includes(k)) return k as VerdictId;
	if (alias[k]) return alias[k];
	throw new Error(`VerdictStamp: unknown verdict "${v}". Use one of: ${VERDICTS.join(', ')}, or "partial"`);
}

export interface VerdictInfo {
	/** Text printed in the stamp (the code readers know from the judge). */
	code: string;
	name: Record<Lang, string>;
	/** Icon paths in a 24 × 24 box, drawn with a round 2.2 stroke; `fill` paths are filled. */
	icon: { stroke: string; fill?: string };
	/** Stamp tilt in degrees (the large size; inline uses half). */
	tilt: number;
	means: Record<Lang, string>;
	check: Record<Lang, [string, string, string]>;
	/** A one-line joke for the decoder card (decorative: hidden when fun mode is off). */
	quip: Record<Lang, string>;
}

export const VERDICT_INFO: Record<VerdictId, VerdictInfo> = {
	AC: {
		code: 'AC',
		name: { en: 'Accepted', vi: 'Chấp nhận' },
		icon: { stroke: 'M5 12.5l4.6 4.6L19.5 7' },
		tilt: -4,
		means: {
			en: 'Your output matched on every test, inside the time and memory limits.',
			vi: 'Output của bạn khớp ở mọi test, trong giới hạn thời gian và bộ nhớ.',
		},
		check: {
			en: [
				'Read the solved note or the editorial anyway: is there a simpler idea?',
				'Write the new trick in your notebook while it is fresh.',
				'Time close to the limit? On a slower judge the same code may get TLE.',
			],
			vi: [
				'Vẫn đọc ghi chú lời giải hoặc editorial: có ý tưởng gọn hơn không?',
				'Ghi mẹo mới vào sổ tay khi bạn còn nhớ rõ.',
				'Thời gian sát giới hạn? Sang máy chấm chậm hơn, cùng code đó có thể dính TLE.',
			],
		},
		quip: { en: 'The two best letters in programming.', vi: 'AC trong mơ, nay thành thật.' },
	},
	WA: {
		code: 'WA',
		name: { en: 'Wrong Answer', vi: 'Sai kết quả' },
		icon: { stroke: 'M6.5 6.5l11 11M17.5 6.5l-11 11' },
		tilt: 3,
		means: {
			en: 'The program finished, but printed a wrong answer on some test.',
			vi: 'Chương trình chạy xong, nhưng in ra đáp án sai ở một test nào đó.',
		},
		check: {
			en: [
				'Overflow: does a sum or a product pass 2·10⁹? Use `long long`.',
				'Off-by-one and edge cases: n = 1, all values equal, the largest values.',
				'Re-read the statement: output format, 0- or 1-based, "modulo", several test cases (reset!).',
			],
			vi: [
				'Tràn số: có tổng hay tích nào vượt 2·10⁹ không? Dùng `long long`.',
				'Lệch một và trường hợp biên: n = 1, mọi giá trị bằng nhau, giá trị lớn nhất.',
				'Đọc lại đề: định dạng output, đánh số từ 0 hay 1, "modulo", nhiều test (nhớ reset!).',
			],
		},
		quip: { en: 'Passed the samples, failed test 2.', vi: 'Test 1 đúng, test 2 sai.' },
	},
	TLE: {
		code: 'TLE',
		name: { en: 'Time Limit Exceeded', vi: 'Quá thời gian' },
		icon: {
			stroke: 'M6.5 3.5h11M6.5 20.5h11M8 3.5v2.2c0 3 8 3.6 8 6.3s-8 3.3-8 6.3v2.2M16 3.5v2.2c0 3-8 3.6-8 6.3s8 3.3 8 6.3v2.2',
			fill: 'M9.6 19.2c0-1.6 2.4-2.4 2.4-3.6 0 1.2 2.4 2 2.4 3.6z',
		},
		tilt: -2.5,
		means: {
			en: 'The program did not finish inside the time limit (or it waits forever for input).',
			vi: 'Chương trình không chạy xong trong giới hạn thời gian (hoặc đứng chờ input mãi).',
		},
		check: {
			en: [
				'Complexity vs limits: put the largest n into your O(·), at about 10⁸ simple steps per second.',
				'Fast I/O: `ios::sync_with_stdio(false); cin.tie(nullptr);` and `\'\\n\'` instead of `endl`.',
				'An endless loop: a `while` that never moves, a binary search that sets `l = mid`.',
			],
			vi: [
				'Độ phức tạp so với giới hạn: thay n lớn nhất vào O(·), với khoảng 10⁸ phép tính đơn giản mỗi giây.',
				'Nhập xuất nhanh: `ios::sync_with_stdio(false); cin.tie(nullptr);` và `\'\\n\'` thay cho `endl`.',
				'Vòng lặp vô tận: một `while` không bao giờ tiến, chặt nhị phân gán `l = mid`.',
			],
		},
		quip: { en: 'Correct… eventually.', vi: 'Đúng đấy, chỉ là hơi lâu.' },
	},
	MLE: {
		code: 'MLE',
		name: { en: 'Memory Limit Exceeded', vi: 'Quá bộ nhớ' },
		icon: {
			stroke: 'M12 15.6c-3.4 0-5.8-3-5.8-6.3S8.6 3.2 12 3.2s5.8 2.8 5.8 6.1-2.4 6.3-5.8 6.3zM12 17.4c-.9 1.3.9 2-.1 3.4',
			fill: 'M10.8 15.4h2.4l-1.2 2z',
		},
		tilt: 2,
		means: {
			en: 'The program used more memory than the problem allows.',
			vi: 'Chương trình dùng nhiều bộ nhớ hơn mức đề cho phép.',
		},
		check: {
			en: [
				'Count the bytes: 10⁸ `int` is 400 MB; 256 MB holds about 6.7·10⁷ `int`.',
				'An n × n table with n = 10⁵? You need another idea, or only two DP rows.',
				'Containers that keep growing: `push_back` in a loop that never stops, one `map` per query.',
			],
			vi: [
				'Đếm byte: 10⁸ số `int` là 400 MB; 256 MB chứa khoảng 6,7·10⁷ số `int`.',
				'Bảng n × n với n = 10⁵? Bạn cần ý khác, hoặc chỉ giữ hai hàng QHĐ.',
				'Container cứ phình ra: `push_back` trong vòng lặp không dừng, mỗi truy vấn một `map`.',
			],
		},
		quip: { en: 'The balloon outgrew the box.', vi: 'Bóng bay to quá, hộp không vừa.' },
	},
	RE: {
		code: 'RE',
		name: { en: 'Runtime Error', vi: 'Lỗi khi chạy' },
		icon: {
			stroke: 'M10 3.5l1.6 4.4 4.4 1.6-4.4 1.6L10 15.5l-1.6-4.4L4 9.5l4.4-1.6zM17.5 13.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z',
		},
		tilt: -3,
		means: {
			en: 'The program crashed: an index out of range, a division by zero, a stack overflow, or an exception.',
			vi: 'Chương trình dừng đột ngột: chỉ số ra ngoài mảng, chia cho 0, tràn stack hoặc ném ngoại lệ.',
		},
		check: {
			en: [
				'Index out of range: size `n + 1` when you use 1..n, no index −1. The sanitizer build names the line.',
				'Recursion 10⁶ levels deep overflows the stack: use a loop or your own stack.',
				'Empty and zero: `.top()` or `.front()` on an empty container, `x / 0`, `x % 0`.',
			],
			vi: [
				'Chỉ số ra ngoài mảng: cần kích thước `n + 1` khi dùng 1..n, không có chỉ số −1. Bản build có sanitizer chỉ ra đúng dòng.',
				'Đệ quy sâu 10⁶ tầng làm tràn stack: chuyển sang vòng lặp hoặc tự dùng stack.',
				'Rỗng và số 0: `.top()` hay `.front()` khi container rỗng, `x / 0`, `x % 0`.',
			],
		},
		quip: { en: 'But it works on my machine!', vi: 'Máy mình chạy được mà!' },
	},
	CE: {
		code: 'CE',
		name: { en: 'Compilation Error', vi: 'Lỗi biên dịch' },
		icon: {
			stroke: 'M9 4C7 4 6.5 5 6.5 6.6v2.6c0 1.5-.9 2.6-2.5 2.8 1.6.2 2.5 1.3 2.5 2.8v2.6C6.5 19 7 20 9 20M15 4c2 0 2.5 1 2.5 2.6v2.6c0 1.5.9 2.6 2.5 2.8-1.6.2-2.5 1.3-2.5 2.8v2.6c0 1.6-.5 2.6-2.5 2.6',
		},
		tilt: 2.5,
		means: {
			en: 'The judge could not compile your code, so no test ran at all.',
			vi: 'Máy chấm không biên dịch được code của bạn, nên chưa test nào được chạy.',
		},
		check: {
			en: [
				'Compile locally with warnings before you submit: a missing `;` or a typo is a CE.',
				'Pick the right language and standard on the judge (C++17 or newer).',
				'Headers or functions only one compiler has: `<conio.h>`, `gets`, MSVC-only code.',
			],
			vi: [
				'Biên dịch ở máy bạn, bật cảnh báo, trước khi nộp: thiếu `;` hay gõ nhầm là CE.',
				'Chọn đúng ngôn ngữ và chuẩn trên máy chấm (C++17 trở lên).',
				'Header hay hàm chỉ một trình biên dịch có: `<conio.h>`, `gets`, code chỉ chạy trên MSVC.',
			],
		},
		quip: { en: 'The judge never even ran it.', vi: 'Máy chấm còn chưa kịp chạy.' },
	},
	PE: {
		code: 'PE',
		name: { en: 'Presentation Error', vi: 'Sai định dạng' },
		icon: { stroke: 'M4 6.5h9M4 12h16M9 17.5h11', fill: 'M4.6 16.3h2.4v2.4H4.6z' },
		tilt: -2,
		means: {
			en: 'Right numbers, wrong layout: spaces, line breaks or letter case differ. Most judges today report this as WA.',
			vi: 'Đúng số nhưng sai cách trình bày: dấu cách, xuống dòng hay chữ hoa, chữ thường khác. Phần lớn máy chấm ngày nay báo lỗi này là WA.',
		},
		check: {
			en: [
				'The exact format: one answer per line or all on one line? "YES" or "Yes"?',
				'Debug output left in: `cerr` is fine, an extra `cout` is not.',
				'Labels such as `Case #1: ` with exactly the spaces the statement shows.',
			],
			vi: [
				'Đúng định dạng: mỗi đáp án một dòng hay chung một dòng? "YES" hay "Yes"?',
				'Còn sót output debug: `cerr` thì được, một `cout` thừa thì không.',
				'Nhãn như `Case #1: ` phải đúng từng dấu cách như trong đề.',
			],
		},
		quip: { en: 'Right numbers, wrong spaces.', vi: 'Đúng số, sai dấu cách.' },
	},
	PC: {
		code: 'PC',
		name: { en: 'Partially Correct', vi: 'Đúng một phần' },
		icon: { stroke: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16z', fill: 'M12 4a8 8 0 0 1 0 16z' },
		tilt: 3,
		means: {
			en: 'Some subtasks or tests pass and others do not (IOI-style scoring, points per subtask).',
			vi: 'Một số subtask hoặc test qua, số còn lại không (chấm kiểu IOI, điểm theo subtask).',
		},
		check: {
			en: [
				'Which subtasks fail? Small ones failing means a bug (WA); only large ones failing means complexity (TLE).',
				'Did you write a solution for each subtask\'s limits? A slower one for small n still earns points.',
				'Special cases the subtasks name: n = 1, a tree that is a path, all values equal.',
			],
			vi: [
				'Subtask nào sai? Subtask nhỏ sai là có bug (WA); chỉ subtask lớn sai là do độ phức tạp (TLE).',
				'Bạn đã có lời giải cho giới hạn của từng subtask chưa? Lời giải chậm cho n nhỏ vẫn có điểm.',
				'Trường hợp đặc biệt mà subtask nêu: n = 1, cây là một đường thẳng, mọi giá trị bằng nhau.',
			],
		},
		quip: { en: 'Points on the board, more to collect.', vi: 'Có điểm rồi, vẫn còn điểm để lấy.' },
	},
};

export const DECODER_TEXT = {
	en: { means: 'What it usually means', check: 'Check these first', next: 'Then', title: 'Judge verdicts, decoded', label: 'Verdict', lead: 'The judge answers in two or three letters. Here is what each one usually means, and where to look first.' },
	vi: { means: 'Thường có nghĩa là', check: 'Kiểm tra trước', next: 'Sau đó', title: 'Giải mã kết quả chấm', label: 'Kết quả chấm', lead: 'Máy chấm chỉ trả lời bằng hai, ba chữ cái. Đây là ý nghĩa thường gặp của từng kết quả, và chỗ bạn nên xem trước tiên.' },
} as const;

/** Escape HTML, then turn `code` spans into <code>. */
export function inlineCode(s: string): string {
	const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	return esc.replace(/`([^`]+)`/g, '<code>$1</code>');
}

/** Deterministic speckle mask for the stamp texture: small "missing ink" dots in an SVG tile (data URI). */
export function speckleMask(seed = 7, w = 90, h = 44, count = 46): string {
	let s = seed >>> 0;
	const rnd = () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 2 ** 32;
	};
	const dots: string[] = [];
	for (let i = 0; i < count; i++) {
		const x = (rnd() * w).toFixed(1);
		const y = (rnd() * h).toFixed(1);
		const big = rnd() < 0.07;
		const rx = (big ? 1.1 + rnd() * 1.0 : 0.3 + rnd() * 0.6).toFixed(2);
		const ry = (Number(rx) * (0.5 + rnd() * 0.6)).toFixed(2);
		dots.push(`<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}'/>`);
	}
	// A couple of thin worn streaks, like an uneven stamp pad.
	for (let i = 0; i < 2; i++) {
		const y = (rnd() * h).toFixed(1);
		dots.push(`<rect x='${(rnd() * w * 0.5).toFixed(1)}' y='${y}' width='${(10 + rnd() * 18).toFixed(1)}' height='0.7' rx='0.35'/>`);
	}
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${dots.join('')}</svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
}
