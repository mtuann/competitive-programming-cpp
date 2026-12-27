import type { Kind, Lang, LinkKey, PresetName, SortKey, Status } from './finder';

export interface Strings {
	quickStart: string;
	presets: Record<PresetName, { title: string; body: string }>;
	filters: string;
	search: string;
	searchPlaceholder: string;
	kind: string;
	status: string;
	area: string;
	topic: string;
	difficulty: string;
	source: string;
	/** Source option that keeps every problem with a Vietnamese statement. */
	viSource: string;
	bucket: string;
	year: string;
	sort: string;
	size: string;
	all: string;
	kinds: Record<Kind, string>;
	kindsOne: Record<Kind, string>;
	statusFilter: Record<'new' | 'logged', string>;
	statuses: Record<Status, string>;
	mark: string;
	markFor: string;
	sorts: Record<SortKey, string>;
	sizeAll: string;
	sizeN: string;
	matching: string;
	matchingOne: string;
	showing: string;
	showMore: string;
	clear: string;
	shuffle: string;
	/** Hint under the "nothing matches" empty state (the title comes from EmptyState). */
	empty: string;
	/** Hint under an own list (a status filter) with nothing in it yet. */
	emptyList: Record<Status | 'logged', string>;
	showAll: string;
	/** Link next to the counters, to the progress block of the page (heading "Your Status"). */
	progressLink: string;
	progressHref: string;
	loading: string;
	error: string;
	links: Record<LinkKey, string>;
	progress: string;
	savedLocal: string;
	noStorage: string;
	opensNewTab: string;
	statAvg: string;
	statAvgTitle: string;
	statSolved: string;
	statSolvedTitle: string;
	noTopic: string;
	noTopicTitle: string;
	contestError: string;
	topicCard: {
		label: string;
		counts: string;
		microtopics: string;
		more: string;
		learning: string;
		practice: string;
		followUp: string;
		companions: string;
		loading: string;
		error: string;
	};
	sourceKinds: Record<string, string>;
	areas: Record<string, string>;
	difficulties: Record<string, string>;
	buckets: Record<string, string>;
}

const en: Strings = {
	quickStart: 'Quick start',
	presets: {
		attempted: { title: 'Resume attempted', body: 'Problems you tried but have not finished.' },
		todo: { title: 'My to-do list', body: 'Problems you picked but have not started.' },
		review: { title: 'Review solved', body: 'Solve them again so the idea sticks.' },
		warmup: { title: 'Warm-up', body: 'Easy problems you have not done yet.' },
		core: { title: 'Core practice', body: 'Key external problems, not done yet.' },
		challenge: { title: 'Challenge', body: 'Harder problems once a topic feels solid.' },
	},
	filters: 'Filters',
	search: 'Search',
	searchPlaceholder: 'Title, topic, tag, technique…',
	kind: 'Kind',
	status: 'My status',
	area: 'Area',
	topic: 'Topic',
	difficulty: 'Difficulty',
	source: 'Source',
	viSource: 'Vietnamese statement (VNOJ, VOI, VNOI Cup)',
	bucket: 'Practice set',
	year: 'Contest year',
	sort: 'Sort',
	size: 'Per session',
	all: 'All',
	kinds: { repo: 'Solved notes (with solution)', external: 'External practice', contest: 'Official contest tasks' },
	kindsOne: { repo: 'Solved note', external: 'External', contest: 'Official contest' },
	statusFilter: { new: 'Not marked yet', logged: 'Anything I marked' },
	statuses: { todo: 'To do', attempted: 'Attempted', solved: 'Solved', reviewed: 'Reviewed' },
	mark: 'Mark…',
	markFor: 'Status for {title}',
	sorts: { queue: 'Suggested order', difficulty: 'Easiest first', topic: 'By topic', source: 'By source', random: 'Random' },
	sizeAll: 'All',
	sizeN: '{n} problems',
	matching: '{m} matching problems',
	matchingOne: '1 matching problem',
	showing: 'showing {n}',
	showMore: 'Show {k} more',
	clear: 'Clear filters',
	shuffle: 'Shuffle',
	empty: 'Remove one filter, or search with fewer words.',
	emptyList: {
		todo: "Choose 'To do' on a problem you want to solve, and it waits here.",
		attempted: "Choose 'Attempted' on a problem you started, and it waits here.",
		solved: "Tick Done on a topic page or choose 'Solved' here; solved problems come back here for a second look.",
		reviewed: "Choose 'Reviewed' after you solve a problem for the second time, and it is kept here.",
		logged: "Tick Done on a topic page or choose a status here, and the problem shows up in this list.",
	},
	showAll: 'Show all problems',
	progressLink: 'My progress',
	progressHref: '#your-status',
	loading: 'Loading problems…',
	error: 'Could not load the problem catalog.',
	links: {
		note: 'Note',
		tutorial: 'Tutorial',
		ladder: 'Ladder',
		judge: 'Judge',
		code: 'Code',
		problem: 'Problem',
		statement: 'Statement',
		solution: 'Official solution',
		archive: 'Contest archive',
	},
	progress: '{solved} solved · {reviewed} reviewed · {total} problems',
	savedLocal: 'Your status marks are saved in this browser only.',
	noStorage: 'This browser blocks storage, so status marks will be lost when you leave.',
	opensNewTab: '(opens on an external site)',
	statAvg: 'avg. score {avg}',
	statAvgTitle: 'Average score of all contestants on this task (100 = everyone solved it)',
	statSolved: '{solved}/{teams} teams solved',
	statSolvedTitle: 'Teams that solved this problem in the contest, out of all teams',
	noTopic: 'no topic mapped yet',
	noTopicTitle: 'Topics are added only from an official solution or another trusted source; this task has none yet.',
	contestError: 'Could not load the official contest tasks; the other problems are shown.',
	topicCard: {
		label: 'Topic',
		counts: '{r} solved notes · {x} external problems',
		microtopics: 'Microtopics',
		more: 'Sources and related pages ({n})',
		learning: 'Learning sources',
		practice: 'Practice sources',
		followUp: 'Further reading',
		companions: 'Related pages on this site',
		loading: 'Loading the topic card…',
		error: 'Could not load the topic card.',
	},
	sourceKinds: { Primary: 'Primary', Course: 'Course', Reference: 'Reference', 'Essay / Blog': 'Essay / Blog', Practice: 'Practice' },
	areas: {
		foundations: 'Foundations',
		'data-structures': 'Data structures',
		graphs: 'Graphs',
		dp: 'Dynamic programming',
		math: 'Math',
		combinatorics: 'Combinatorics (in Math)',
		strings: 'Strings',
		geometry: 'Geometry',
		greedy: 'Greedy',
		advanced: 'Advanced (Contest Techniques, Theory And Breadth)',
	},
	difficulties: {
		easy: 'Easy',
		'easy-medium': 'Easy–Medium',
		medium: 'Medium',
		'medium-hard': 'Medium–Hard',
		hard: 'Hard',
		'very-hard': 'Very hard',
		theory: 'Theory',
	},
	buckets: {
		'warm-up': 'Warm-up',
		core: 'Core',
		classic: 'Classic',
		practice: 'Practice',
		bridge: 'Bridge',
		variants: 'Variants',
		compare: 'Compare',
		'cross-topic': 'Cross-topic',
		stretch: 'Stretch',
		advanced: 'Advanced',
		challenge: 'Challenge',
		theory: 'Theory',
		ladder: 'Practice Ladder',
		other: 'Other (ladder steps)',
	},
};

const vi: Strings = {
	quickStart: 'Bắt đầu nhanh',
	presets: {
		attempted: { title: 'Làm tiếp bài dở', body: 'Bài bạn đã thử nhưng chưa xong.' },
		todo: { title: 'Danh sách cần làm', body: 'Bài bạn đã chọn nhưng chưa bắt đầu.' },
		review: { title: 'Ôn bài đã giải', body: 'Giải lại để nhớ ý tưởng lâu hơn.' },
		warmup: { title: 'Khởi động', body: 'Bài dễ mà bạn chưa làm.' },
		core: { title: 'Luyện cốt lõi', body: 'Bài luyện thêm trọng tâm, chưa làm.' },
		challenge: { title: 'Thử thách', body: 'Bài khó hơn, khi chủ đề đã vững.' },
	},
	filters: 'Bộ lọc',
	search: 'Tìm kiếm',
	searchPlaceholder: 'Tên bài, chủ đề, thẻ, kỹ thuật…',
	kind: 'Loại bài',
	status: 'Trạng thái của tôi',
	area: 'Lĩnh vực',
	topic: 'Chủ đề',
	difficulty: 'Độ khó',
	source: 'Nguồn',
	viSource: 'Đề tiếng Việt (VNOJ, VOI, VNOI Cup)',
	bucket: 'Nhóm bài',
	year: 'Năm thi',
	sort: 'Sắp xếp',
	size: 'Số bài mỗi lượt',
	all: 'Tất cả',
	kinds: { repo: 'Ghi chú lời giải', external: 'Bài luyện thêm', contest: 'Bài từ kỳ thi chính thức' },
	kindsOne: { repo: 'Ghi chú lời giải', external: 'Luyện thêm', contest: 'Kỳ thi chính thức' },
	statusFilter: { new: 'Chưa đánh dấu', logged: 'Đã đánh dấu (mọi loại)' },
	statuses: { todo: 'Cần làm', attempted: 'Đang làm', solved: 'Đã giải', reviewed: 'Đã ôn' },
	mark: 'Đánh dấu…',
	markFor: 'Trạng thái của bài {title}',
	sorts: { queue: 'Thứ tự gợi ý', difficulty: 'Dễ trước', topic: 'Theo chủ đề', source: 'Theo nguồn', random: 'Ngẫu nhiên' },
	sizeAll: 'Tất cả',
	sizeN: '{n} bài',
	matching: '{m} bài phù hợp',
	matchingOne: '1 bài phù hợp',
	showing: 'đang hiện {n}',
	showMore: 'Xem thêm {k} bài',
	clear: 'Xóa bộ lọc',
	shuffle: 'Xáo lại',
	empty: 'Bạn bỏ bớt một bộ lọc, hoặc tìm với ít từ hơn.',
	emptyList: {
		todo: 'Bạn chọn "Cần làm" ở một bài muốn giải, bài đó sẽ chờ bạn ở đây.',
		attempted: 'Bạn chọn "Đang làm" ở một bài đã bắt đầu, bài đó sẽ chờ bạn ở đây.',
		solved: 'Bạn tích ô "Đã làm" ở trang chủ đề hoặc chọn "Đã giải" ở đây; bài đã giải sẽ nằm trong danh sách này để bạn ôn lại.',
		reviewed: 'Bạn chọn "Đã ôn" sau khi giải lại một bài, bài đó sẽ được giữ ở đây.',
		logged: 'Bạn tích ô "Đã làm" ở trang chủ đề hoặc chọn một trạng thái ở đây, bài đó sẽ hiện trong danh sách này.',
	},
	showAll: 'Hiện mọi bài',
	progressLink: 'Tiến độ của tôi',
	progressHref: '#trạng-thái-của-bạn',
	loading: 'Đang tải danh sách bài…',
	error: 'Không tải được danh sách bài.',
	links: {
		note: 'Ghi chú',
		tutorial: 'Bài giảng',
		ladder: 'Thang bài',
		judge: 'Đề bài',
		code: 'Code',
		problem: 'Đề bài',
		statement: 'Đề gốc',
		solution: 'Lời giải chính thức',
		archive: 'Kho đề kỳ thi',
	},
	progress: 'Đã giải {solved} · đã ôn {reviewed} · tổng {total} bài',
	savedLocal: 'Trạng thái bạn đánh dấu chỉ được lưu trên trình duyệt này.',
	noStorage: 'Trình duyệt đang chặn bộ nhớ cục bộ nên trạng thái sẽ mất khi bạn rời trang.',
	opensNewTab: '(mở trang bên ngoài)',
	statAvg: 'điểm TB {avg}',
	statAvgTitle: 'Điểm trung bình của mọi thí sinh ở bài này (100 = ai cũng giải được)',
	statSolved: '{solved}/{teams} đội giải được',
	statSolvedTitle: 'Số đội giải được bài trong kỳ thi, trên tổng số đội',
	noTopic: 'chưa gán chủ đề',
	noTopicTitle: 'Chủ đề chỉ được gán theo lời giải chính thức hoặc một nguồn tin cậy khác; bài này chưa có.',
	contestError: 'Không tải được các bài từ kỳ thi chính thức; các bài khác vẫn hiện bình thường.',
	topicCard: {
		label: 'Chủ đề',
		counts: '{r} ghi chú lời giải · {x} bài luyện thêm',
		microtopics: 'Ý nhỏ trong chủ đề',
		more: 'Nguồn tham khảo và trang liên quan ({n})',
		learning: 'Nguồn để học',
		practice: 'Nguồn bài luyện',
		followUp: 'Đọc thêm',
		companions: 'Trang liên quan trên site',
		loading: 'Đang tải thẻ chủ đề…',
		error: 'Không tải được thẻ chủ đề.',
	},
	sourceKinds: { Primary: 'Nguồn gốc', Course: 'Khóa học', Reference: 'Tài liệu tra cứu', 'Essay / Blog': 'Bài viết / blog', Practice: 'Luyện tập' },
	areas: {
		foundations: 'Nền tảng',
		'data-structures': 'Cấu trúc dữ liệu',
		graphs: 'Đồ thị',
		dp: 'Quy hoạch động',
		math: 'Toán',
		combinatorics: 'Tổ hợp (trong Toán)',
		strings: 'Xâu',
		geometry: 'Hình học',
		greedy: 'Tham lam',
		advanced: 'Nâng cao (Kỹ thuật thi đấu, Lý thuyết và mở rộng)',
	},
	difficulties: {
		easy: 'Dễ',
		'easy-medium': 'Dễ–Trung bình',
		medium: 'Trung bình',
		'medium-hard': 'Trung bình–Khó',
		hard: 'Khó',
		'very-hard': 'Rất khó',
		theory: 'Lý thuyết',
	},
	buckets: {
		'warm-up': 'Khởi động',
		core: 'Cốt lõi',
		classic: 'Kinh điển',
		practice: 'Luyện tập',
		bridge: 'Bắc cầu',
		variants: 'Biến thể',
		compare: 'So sánh',
		'cross-topic': 'Liên chủ đề',
		stretch: 'Mở rộng',
		advanced: 'Nâng cao',
		challenge: 'Thử thách',
		theory: 'Lý thuyết',
		ladder: 'Thang bài',
		other: 'Khác (theo thang bài)',
	},
};

export const STRINGS: Record<Lang, Strings> = { en, vi };

export function fmt(template: string, vars: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}
