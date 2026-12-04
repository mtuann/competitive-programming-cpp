/**
 * The Bug Zoo: one creature per classic bug, chosen by page coverage over the whole site (the Common Mistakes
 * headings counted in showcase-reports/visual-audit-core.md and visual-audit-rest.md). The drawing of each creature is
 * BugArt.svelte; everything a reader must know lives here as text, in EN and VI, so it survives fun mode off.
 *
 * Text may contain `code` spans (backticks); components render them as <code>.
 */
export type Lang = 'en' | 'vi';
export type Severity = 1 | 2 | 3;
export type Verdict = 'WA' | 'TLE' | 'RE' | 'MLE';

export interface Bug {
	/** Creature name. */
	name: Record<Lang, string>;
	/** One line: where it bites. */
	habitat: Record<Lang, string>;
	/** One line: how to tame it. */
	tame: Record<Lang, string>;
	/** Main body color of the creature (also the card accent). */
	color: string;
	/** 1 mischievous, 2 sneaky, 3 menacing: how often and how badly it bites. */
	severity: Severity;
	/** The verdicts it usually causes. */
	verdicts: Verdict[];
	/** Approximate number of topic pages whose Common Mistakes name this bug (both audits, 2026-12-03). */
	auditPages: number;
}

export const BUG_IDS = [
	'overflow',
	'off-by-one',
	'stack-depth',
	'tie',
	'lazy',
	'leftover',
	'neg-mod',
	'fake-prime',
	'float',
	'identity',
	'order',
	'max-heap',
	'slow-io',
	'restart',
	'one-way',
	'parent',
	'uncapped',
] as const;

export type BugId = (typeof BUG_IDS)[number];

export const BUGS: Record<BugId, Bug> = {
	overflow: {
		name: { en: 'Overflow Ogre', vi: 'Chằn Tinh Tràn Số' },
		habitat: {
			en: 'Products and sums that outgrow 32 bits: `a * b`, `x * (x + 1) / 2`, `1 << 31`, prefix sums of large values.',
			vi: 'Tích và tổng lớn hơn 32 bit: `a * b`, `x * (x + 1) / 2`, `1 << 31`, tổng tiền tố của các giá trị lớn.',
		},
		tame: {
			en: 'Estimate the largest value first, then cast to `long long` (or `__int128`) before the multiply; write `1LL << k`.',
			vi: 'Ước lượng giá trị lớn nhất trước, rồi ép sang `long long` (hoặc `__int128`) trước khi nhân; viết `1LL << k`.',
		},
		color: '#7cc36b',
		severity: 3,
		verdicts: ['WA'],
		auditPages: 68,
	},
	'off-by-one': {
		name: { en: 'Off-by-One Gremlin', vi: 'Quỷ Lùn Lệch Một' },
		habitat: {
			en: 'Loop bounds, `S[r] - S[l - 1]`, an array of `n` cells for indices `1..n`, 0-based and 1-based mixed in one function.',
			vi: 'Cận của vòng lặp, `S[r] - S[l - 1]`, mảng `n` ô cho chỉ số `1..n`, trộn chỉ số từ 0 và từ 1 trong cùng một hàm.',
		},
		tame: {
			en: 'Write the index range next to each array, size it `n + 1` or `n + 2`, and always test `n = 1`.',
			vi: 'Ghi khoảng chỉ số cạnh mỗi mảng, cấp phát `n + 1` hoặc `n + 2` ô, và luôn thử `n = 1`.',
		},
		color: '#3fb8aa',
		severity: 3,
		verdicts: ['WA', 'RE'],
		auditPages: 45,
	},
	'stack-depth': {
		name: { en: 'Recursion Kraken', vi: 'Thủy Quái Đệ Quy' },
		habitat: {
			en: 'Recursive DFS on a path-shaped tree or a long chain: 10^5 to 10^6 nested calls overflow the stack.',
			vi: 'DFS đệ quy trên cây dạng đường thẳng hoặc chuỗi dài: 10^5 đến 10^6 lời gọi lồng nhau làm tràn stack.',
		},
		tame: {
			en: 'Use an explicit stack or a BFS order for deep trees; raise the stack limit only where the judge allows it.',
			vi: 'Dùng stack tự quản lý hoặc thứ tự BFS cho cây sâu; chỉ tăng giới hạn stack khi trình chấm cho phép.',
		},
		color: '#e0729a',
		severity: 2,
		verdicts: ['RE'],
		auditPages: 16,
	},
	tie: {
		name: { en: 'Equality Imp', vi: 'Tiểu Quỷ Dấu Bằng' },
		habitat: {
			en: '`<` against `<=` in comparators, monotonic stacks, sweeps and binary search; equal keys with no tie rule.',
			vi: '`<` hay `<=` trong hàm so sánh, stack đơn điệu, đường quét và tìm kiếm nhị phân; các khóa bằng nhau mà chưa có luật hòa.',
		},
		tame: {
			en: 'Decide what a tie does before coding, keep comparators strict (`<`), and test an input where everything is equal.',
			vi: 'Quyết định trước khi code: hai phần tử bằng nhau thì xử lý thế nào; hàm so sánh phải chặt (`<`); thử một input toàn phần tử bằng nhau.',
		},
		color: '#ef7d45',
		severity: 2,
		verdicts: ['WA', 'RE'],
		auditPages: 17,
	},
	lazy: {
		name: { en: 'Lazy Sloth', vi: 'Con Lười Quên Đẩy' },
		habitat: {
			en: 'Lazy segment trees, treaps and splay trees: a tag never pushed down before visiting the children, or a node never pulled up after.',
			vi: 'Cây phân đoạn lazy, treap và splay: nhãn lazy chưa được đẩy xuống trước khi xuống con, hoặc nút chưa được cập nhật lại sau đó.',
		},
		tame: {
			en: 'Call `push` at the top of every function that goes down, and `pull` right after the children change.',
			vi: 'Gọi `push` ở đầu mọi hàm đi xuống cây, và gọi `pull` ngay sau khi các con thay đổi.',
		},
		color: '#b08a66',
		severity: 3,
		verdicts: ['WA'],
		auditPages: 7,
	},
	leftover: {
		name: { en: 'Leftover Leech', vi: 'Con Đỉa Test Cũ' },
		habitat: {
			en: 'Multi-test input: globals, adjacency lists, visited marks and counters still holding the previous test.',
			vi: 'Input nhiều test: biến toàn cục, danh sách kề, mảng đánh dấu và bộ đếm vẫn còn dữ liệu của test trước.',
		},
		tame: {
			en: 'Reset exactly what you used at the start of each test, and run two test cases back to back.',
			vi: 'Đầu mỗi test, xóa đúng phần bạn đã dùng, và chạy thử hai test liền nhau.',
		},
		color: '#8b6fd6',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 7,
	},
	'neg-mod': {
		name: { en: 'Modulo Mimic', vi: 'Rương Ma Số Âm' },
		habitat: {
			en: 'In C++ `(a - b) % m` can be negative: hashes, CRT, modular counting, anything that subtracts before the `%`.',
			vi: 'Trong C++ `(a - b) % m` có thể âm: hash, định lý số dư Trung Hoa, đếm theo modulo, mọi chỗ trừ trước khi lấy `%`.',
		},
		tame: {
			en: 'Normalize with `((x % m) + m) % m`, or add `m` before every `%` that follows a subtraction.',
			vi: 'Chuẩn hóa bằng `((x % m) + m) % m`, hoặc cộng thêm `m` trước mọi phép `%` đứng sau một phép trừ.',
		},
		color: '#c98a3d',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 9,
	},
	'fake-prime': {
		name: { en: 'Prime Impostor', vi: 'Kẻ Giả Danh Số Nguyên Tố' },
		habitat: {
			en: 'Fermat inverse `a^(m - 2)`, Lucas, Tonelli-Shanks or Berlekamp-Massey used with a modulus that is not prime.',
			vi: 'Nghịch đảo Fermat `a^(m - 2)`, Lucas, Tonelli-Shanks hay Berlekamp-Massey dùng với modulo không phải số nguyên tố.',
		},
		tame: {
			en: 'Check that the modulus is prime; if not, use extended Euclid and check `gcd(a, m) = 1`.',
			vi: 'Kiểm tra modulo có nguyên tố không; nếu không, dùng Euclid mở rộng và kiểm tra `gcd(a, m) = 1`.',
		},
		color: '#5b8def',
		severity: 3,
		verdicts: ['WA'],
		auditPages: 7,
	},
	float: {
		name: { en: 'Float Fog', vi: 'Sương Mù Số Thực' },
		habitat: {
			en: '`double` compared with `==`, slopes and `atan2` in geometry, an EPS of the wrong scale, `sqrt` of a large integer.',
			vi: 'So sánh `double` bằng `==`, hệ số góc và `atan2` trong hình học, EPS sai thang đo, `sqrt` của số nguyên lớn.',
		},
		tame: {
			en: 'Stay in integers when a predicate allows it (cross products); otherwise compare with an EPS chosen for the input scale.',
			vi: 'Giữ số nguyên khi phép kiểm tra cho phép (tích có hướng); nếu không, so sánh với EPS chọn theo thang đo của input.',
		},
		color: '#9fb4d6',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 8,
	},
	identity: {
		name: { en: 'Phantom Zero', vi: 'Bóng Ma Số Không' },
		habitat: {
			en: 'A wrong identity (`0` for a min query), a missing base case, an uninitialized variable, the forgotten empty set.',
			vi: 'Phần tử đơn vị sai (`0` cho truy vấn min), thiếu trường hợp cơ sở, biến chưa khởi tạo, quên tập rỗng.',
		},
		tame: {
			en: 'Write the identity and the base case next to the operation, initialize everything, and test the empty and one-element cases.',
			vi: 'Ghi phần tử đơn vị và trường hợp cơ sở ngay cạnh phép toán, khởi tạo mọi biến, và thử trường hợp rỗng và một phần tử.',
		},
		color: '#c9c3f0',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 10,
	},
	order: {
		name: { en: 'Wrong-Way Worm', vi: 'Sâu Đi Ngược' },
		habitat: {
			en: 'Work done in the wrong order: DP fill order, knapsack loop direction, Aho-Corasick BFS order, sweep events with equal keys.',
			vi: 'Xử lý sai thứ tự: thứ tự điền bảng DP, chiều vòng lặp knapsack, thứ tự BFS của Aho-Corasick, sự kiện quét có khóa bằng nhau.',
		},
		tame: {
			en: 'Before the loop, list the states each step reads and check that they are already final.',
			vi: 'Trước vòng lặp, liệt kê các trạng thái mà mỗi bước đọc, và kiểm tra chúng đã được tính xong.',
		},
		color: '#8fcb3e',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 10,
	},
	'max-heap': {
		name: { en: 'Upside-Down Bat', vi: 'Dơi Lộn Ngược' },
		habitat: {
			en: '`priority_queue` pops the largest element by default: Dijkstra, Huffman, regret greedy.',
			vi: '`priority_queue` mặc định lấy ra phần tử lớn nhất: Dijkstra, Huffman, tham lam có hối tiếc.',
		},
		tame: {
			en: 'Use `greater<>` for a min-heap, or push negated keys, and say which one in a comment.',
			vi: 'Dùng `greater<>` để có min-heap, hoặc đẩy vào khóa đổi dấu, và ghi chú rõ bạn chọn cách nào.',
		},
		color: '#7a68b0',
		severity: 2,
		verdicts: ['WA', 'TLE'],
		auditPages: 5,
	},
	'slow-io': {
		name: { en: 'endl Snail', vi: 'Ốc Sên endl' },
		habitat: {
			en: '`endl` in a big output loop, `cin` without `sync_with_stdio(false)`; in interactive problems, the opposite: no flush.',
			vi: '`endl` trong vòng lặp in nhiều dòng, `cin` khi chưa tắt `sync_with_stdio`; còn bài tương tác thì ngược lại: quên flush.',
		},
		tame: {
			en: "Print `'\\n'` and turn off sync once; flush only when the judge must answer (interactive problems).",
			vi: "In `'\\n'` và tắt đồng bộ một lần; chỉ flush khi trình chấm cần trả lời (bài tương tác).",
		},
		color: '#e5a63b',
		severity: 1,
		verdicts: ['TLE'],
		auditPages: 3,
	},
	restart: {
		name: { en: 'Restart Goldfish', vi: 'Cá Vàng Hay Quên' },
		habitat: {
			en: 'Known work thrown away: KMP falling back to 0, Manacher restarting the radius at 1, Kasai resetting `h` every step.',
			vi: 'Vứt bỏ những gì đã biết: KMP lùi về 0, Manacher bắt đầu lại bán kính từ 1, Kasai đặt lại `h` ở mỗi bước.',
		},
		tame: {
			en: 'Reuse what the invariant already guarantees (failure link, mirror radius, `h - 1`): the linear bound depends on it.',
			vi: 'Dùng lại điều bất biến đã bảo đảm (liên kết thất bại, bán kính đối xứng, `h - 1`): độ phức tạp tuyến tính dựa vào đó.',
		},
		color: '#ff9a3c',
		severity: 1,
		verdicts: ['TLE'],
		auditPages: 3,
	},
	'one-way': {
		name: { en: 'One-Way Arrow', vi: 'Mũi Tên Một Chiều' },
		habitat: {
			en: 'An undirected edge stored or updated in one direction only: `adj[a]` without `adj[b]`, a flow street without its twin arc, an Euler edge marked used in one list, a contraction that merges only one side of the matrix.',
			vi: 'Cạnh vô hướng chỉ được lưu hoặc cập nhật theo một chiều: có `adj[a]` mà thiếu `adj[b]`, con đường trong bài luồng thiếu cung chiều ngược, cạnh Euler chỉ được đánh dấu ở một danh sách, phép co đỉnh chỉ gộp một phía của ma trận.',
		},
		tame: {
			en: 'Write both directions in one helper (`add_edge(a, b)` fills both lists), give each edge an id, and test an input that lists the edge as `b a`.',
			vi: 'Viết cả hai chiều trong một hàm (`add_edge(a, b)` thêm vào cả hai danh sách), gán cho mỗi cạnh một id, và thử một input ghi cạnh theo thứ tự `b a`.',
		},
		color: '#f07167',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 4,
	},
	parent: {
		name: { en: 'Boomerang', vi: 'Boomerang Quay Đầu' },
		habitat: {
			en: 'DFS or BFS on a tree stored as an undirected adjacency list: the parent is in `adj[u]` too, so the walk flies back where it came from, loops forever, or counts the parent as a child.',
			vi: 'DFS hoặc BFS trên cây lưu bằng danh sách kề vô hướng: đỉnh cha cũng nằm trong `adj[u]`, nên lượt duyệt bay ngược về chỗ vừa đi, lặp mãi, hoặc tính đỉnh cha như một đỉnh con.',
		},
		tame: {
			en: 'Carry the parent along and put `if (v == p) continue;` first in the loop; with parallel edges, skip by edge id instead. Test `n = 2`.',
			vi: 'Mang theo đỉnh cha và đặt `if (v == p) continue;` ở đầu vòng lặp; nếu có cạnh song song, hãy bỏ qua theo id cạnh. Thử `n = 2`.',
		},
		color: '#c86dd7',
		severity: 2,
		verdicts: ['WA', 'TLE', 'RE'],
		auditPages: 2,
	},
	uncapped: {
		name: { en: 'Funhouse Mirror', vi: 'Gương Phóng Đại' },
		habitat: {
			en: 'Z-function and Manacher copying the mirror value in full (`z[i - l]`, `d1[l + r - i]`): the copy claims letters past the right end `r` of the box, which nobody has compared yet.',
			vi: 'Z-function và Manacher chép nguyên giá trị đối xứng (`z[i - l]`, `d1[l + r - i]`): bản chép khẳng định cả những ký tự nằm sau đầu phải `r` của hộp, nơi chưa ai so sánh.',
		},
		tame: {
			en: 'Cap every copy at the box: `min(r - i, z[i - l])`, `min(d1[mirror], r - i + 1)`; only the comparison loop may go past `r`. Test `aaab`.',
			vi: 'Luôn chặn bản chép trong hộp: `min(r - i, z[i - l])`, `min(d1[mirror], r - i + 1)`; chỉ vòng lặp so sánh mới được đi quá `r`. Thử `aaab`.',
		},
		color: '#6cc4e8',
		severity: 2,
		verdicts: ['WA'],
		auditPages: 2,
	},
};

export const SEVERITY_LABEL: Record<Severity, Record<Lang, string>> = {
	1: { en: 'mischievous', vi: 'tinh nghịch' },
	2: { en: 'sneaky', vi: 'lén lút' },
	3: { en: 'menacing', vi: 'hung dữ' },
};

export function isBugId(id: string): id is BugId {
	return (BUG_IDS as readonly string[]).includes(id);
}

/** Zoo order: most widespread first. */
export const ZOO_ORDER: BugId[] = [...BUG_IDS].sort((a, b) => BUGS[b].auditPages - BUGS[a].auditPages || BUG_IDS.indexOf(a) - BUG_IDS.indexOf(b));

/** Anchor id of a creature's card on the zoo page. */
export const bugAnchor = (id: BugId) => `bug-${id}`;

/** Link to a creature on the zoo page, in the page language. */
export function zooHref(base: string, id: BugId, lang: Lang): string {
	const b = base.endsWith('/') ? base : `${base}/`;
	return `${b}${lang === 'vi' ? 'vi/' : ''}docs/bug-zoo/#${bugAnchor(id)}`;
}

/** Splits text on `code` spans: even indices are plain text, odd indices are code. */
export function codeParts(text: string): string[] {
	return text.split('`');
}
