/**
 * Concept diagrams, replacing the old Mermaid SVGs (docs-assets/mermaid/*.mmd).
 * Text lives here in English and Vietnamese so the diagram follows the page language and theme.
 * `href` is a site route relative to the base path (no leading slash); Vietnamese pages get a `vi/` prefix.
 */

export type Lang = 'en' | 'vi';
export type Text = Record<Lang, string>;

export interface FlowNode {
	text: Text;
	href?: string;
	/** start: entry point, result: an outcome, aside: dashed side note */
	kind?: 'start' | 'step' | 'result' | 'aside';
}

export interface FlowSpec {
	type: 'flow';
	title: Text;
	/** Shared steps, top to bottom (left to right on wide screens is not used: vertical reads best on phones). */
	steps: FlowNode[];
	/** Parallel lanes after the shared steps (e.g. query vs update). */
	branches?: { label?: Text; steps: FlowNode[] }[];
	/** Steps after the lanes merge again. */
	after?: FlowNode[];
	/** A dashed side note attached to the end. */
	aside?: FlowNode;
}

export interface ChooserSpec {
	type: 'chooser';
	title: Text;
	question: Text;
	options: { when: Text; then: FlowNode; why?: Text }[];
}

export type DiagramSpec = FlowSpec | ChooserSpec;

const t = (en: string, vi: string): Text => ({ en, vi });

export const diagrams: Record<string, DiagramSpec> = {
	'bfs-dfs-chooser': {
		type: 'chooser',
		title: t('BFS or DFS?', 'BFS hay DFS?'),
		question: t('What invariant does the statement actually need?', 'Đề bài thực sự cần bất biến nào?'),
		options: [
			{
				when: t('Fewest edges or moves in an unweighted graph', 'Ít cạnh / ít bước nhất trên đồ thị không trọng số'),
				then: { text: t('Choose BFS', 'Chọn BFS'), kind: 'result' },
				why: t('Distance layers stay correct: every vertex is reached first by a shortest path.', 'Các lớp khoảng cách luôn đúng: mỗi đỉnh được chạm tới lần đầu bằng một đường ngắn nhất.'),
			},
			{
				when: t('Search-tree structure, components, cycles, or timestamps', 'Cấu trúc cây DFS, thành phần liên thông, chu trình hoặc mốc thời gian'),
				then: { text: t('Choose DFS', 'Chọn DFS'), kind: 'result' },
				why: t('One active branch stays visible: the recursion stack is exactly the current root-to-vertex path.', 'Luôn thấy một nhánh đang mở: ngăn xếp đệ quy chính là đường đi từ gốc tới đỉnh hiện tại.'),
			},
		],
	},

	'difference-arrays-endpoints': {
		type: 'flow',
		title: t('Difference array: touch only the endpoints', 'Mảng hiệu: chỉ chạm vào hai đầu mút'),
		steps: [{ text: t('Range add x on [l, r]', 'Cộng x vào đoạn [l, r]'), kind: 'start' }],
		branches: [
			{ label: t('start', 'bắt đầu'), steps: [{ text: t('Start the effect: diff[l] += x', 'Bật hiệu ứng: diff[l] += x') }] },
			{ label: t('stop', 'kết thúc'), steps: [{ text: t('Stop the effect: diff[r + 1] -= x (if r + 1 exists)', 'Tắt hiệu ứng: diff[r + 1] -= x (nếu r + 1 tồn tại)') }] },
		],
		after: [
			{ text: t('A prefix scan carries the active total forward', 'Quét tiền tố mang tổng đang có hiệu lực đi tiếp') },
			{ text: t('Recovered final array after all offline updates', 'Thu được mảng cuối cùng sau mọi cập nhật offline'), kind: 'result' },
		],
		aside: { text: t('Same mental model as an event sweep on a line', 'Cùng mô hình với quét sự kiện trên trục số'), kind: 'aside' },
	},

	'dp-foundations-state-dag': {
		type: 'flow',
		title: t('From brute force to a DP', 'Từ vét cạn đến quy hoạch động'),
		steps: [
			{ text: t('Many brute-force histories', 'Rất nhiều lịch sử vét cạn khác nhau'), kind: 'start' },
			{ text: t('Keep only the information that matters for the future', 'Chỉ giữ thông tin còn ảnh hưởng tới tương lai') },
			{ text: t('Define one precise state', 'Định nghĩa một trạng thái thật chính xác') },
		],
		branches: [
			{ steps: [{ text: t('Write legal transitions from smaller states', 'Viết các chuyển trạng thái hợp lệ từ trạng thái nhỏ hơn') }] },
			{ steps: [{ text: t('Fix the base cases', 'Chốt các trường hợp cơ sở') }] },
		],
		after: [
			{ text: t('States and dependencies form a DAG', 'Trạng thái và quan hệ phụ thuộc tạo thành một DAG') },
			{ text: t('Evaluate by memoization or in topological order', 'Tính bằng ghi nhớ (memo) hoặc theo thứ tự tô-pô') },
			{ text: t('Cost ≈ number of states × transitions per state', 'Chi phí ≈ số trạng thái × số chuyển mỗi trạng thái'), kind: 'result' },
		],
	},

	'fenwick-blocks': {
		type: 'flow',
		title: t('How Fenwick blocks work', 'Các khối Fenwick hoạt động thế nào'),
		steps: [{ text: t('bit[i] stores one block ending at i: [i − lowbit(i) + 1, i]', 'bit[i] lưu một khối kết thúc tại i: [i − lowbit(i) + 1, i]'), kind: 'start' }],
		branches: [
			{
				label: t('prefix(r)', 'prefix(r)'),
				steps: [
					{ text: t('Keep stripping the rightmost block: r -= lowbit(r)', 'Liên tục bỏ khối bên phải nhất: r -= lowbit(r)') },
					{ text: t('Visited blocks are disjoint and tile [1, r]', 'Các khối đã đi qua rời nhau và phủ kín [1, r]'), kind: 'result' },
				],
			},
			{
				label: t('add(i, delta)', 'add(i, delta)'),
				steps: [
					{ text: t('Climb to every larger block that still contains i: i += lowbit(i)', 'Leo lên mọi khối lớn hơn vẫn chứa i: i += lowbit(i)') },
					{ text: t('Every touched block absorbs the same delta', 'Mọi khối chạm tới đều cộng cùng một delta'), kind: 'result' },
				],
			},
		],
	},

	'segment-tree-canonical-decomposition': {
		type: 'flow',
		title: t('Segment tree in one picture', 'Cây phân đoạn trong một hình'),
		steps: [
			{ text: t('The root stores the whole interval [0, n)', 'Gốc lưu toàn bộ đoạn [0, n)'), kind: 'start' },
			{ text: t('Every node splits its interval into a left and a right half', 'Mỗi nút chia đoạn của nó thành nửa trái và nửa phải') },
		],
		branches: [
			{
				label: t('query [l, r)', 'truy vấn [l, r)'),
				steps: [
					{ text: t('Outside: ignore · fully inside: take it · partial overlap: split', 'Nằm ngoài: bỏ qua · nằm trọn: lấy luôn · giao một phần: chia đôi') },
					{ text: t('The fully covered nodes form a canonical decomposition (O(log n) nodes)', 'Các nút nằm trọn tạo thành phân rã chuẩn (O(log n) nút)'), kind: 'result' },
				],
			},
			{
				label: t('point update', 'cập nhật điểm'),
				steps: [
					{ text: t('Change one leaf, then repair its ancestors', 'Đổi một lá rồi sửa lại các tổ tiên của nó') },
					{ text: t('Only one leaf-to-root path changes', 'Chỉ một đường từ lá lên gốc thay đổi'), kind: 'result' },
				],
			},
		],
	},

	'shortest-paths-chooser': {
		type: 'chooser',
		title: t('Which shortest-path algorithm?', 'Chọn thuật toán đường đi ngắn nhất nào?'),
		question: t('Graph or state graph with additive path cost: what is the strongest guarantee you have?', 'Đồ thị (hoặc đồ thị trạng thái) với chi phí cộng dồn: bạn có đảm bảo mạnh nhất nào?'),
		options: [
			{ when: t('Unweighted, or every move costs 1', 'Không trọng số, hoặc mọi bước đều tốn 1'), then: { text: t('BFS', 'BFS'), href: 'topics/graphs/bfs-dfs/', kind: 'result' }, why: t('O(n + m)', 'O(n + m)') },
			{ when: t('Weights are only 0 or 1', 'Trọng số chỉ là 0 hoặc 1'), then: { text: t('0-1 BFS', 'BFS 0-1'), kind: 'result' }, why: t('deque, O(n + m)', 'hàng đợi hai đầu, O(n + m)') },
			{ when: t('A DAG order is already available', 'Đã có sẵn thứ tự tô-pô (DAG)'), then: { text: t('Shortest paths in topological order', 'Đường đi ngắn nhất theo thứ tự tô-pô'), kind: 'result' }, why: t('O(n + m), negative weights allowed', 'O(n + m), cho phép trọng số âm') },
			{ when: t('All weights are non-negative', 'Mọi trọng số đều không âm'), then: { text: t('Dijkstra', 'Dijkstra'), kind: 'result' }, why: t('O((n + m) log n)', 'O((n + m) log n)') },
			{ when: t('Negative edges matter', 'Có cạnh âm cần xử lý'), then: { text: t('Bellman-Ford', 'Bellman-Ford'), kind: 'result' }, why: t('O(nm), also detects negative cycles', 'O(nm), phát hiện được chu trình âm') },
			{ when: t('All pairs are needed and n is small', 'Cần mọi cặp đỉnh và n nhỏ'), then: { text: t('Floyd-Warshall', 'Floyd-Warshall'), kind: 'result' }, why: t('O(n³)', 'O(n³)') },
		],
	},

	'route-map-door-chooser': {
		type: 'chooser',
		title: t('Which door should you open?', 'Nên mở cánh cửa nào?'),
		question: t('What is the bottleneck right now?', 'Điều gì đang cản bạn lúc này?'),
		options: [
			{ when: t('I need a full beginner route', 'Tôi cần một lộ trình đầy đủ cho người mới'), then: { text: t('Start Here', 'Bắt đầu từ đây'), href: 'docs/start-here/', kind: 'result' } },
			{ when: t('I already know my weak topic', 'Tôi đã biết chủ đề mình yếu'), then: { text: t('Learning Areas', 'Các mảng kiến thức'), href: 'topics/', kind: 'result' }, why: t('topic page → ladder → one note', 'trang chủ đề → thang bài tập → một ghi chú') },
			{ when: t('I need reps more than theory', 'Tôi cần luyện nhiều hơn là học lý thuyết'), then: { text: t('Practice hub', 'Khu luyện tập'), href: 'practice/', kind: 'result' }, why: t('ladders and the problem finder', 'thang bài tập và công cụ tìm bài') },
			{ when: t('I need contest-format training', 'Tôi cần luyện theo định dạng thi'), then: { text: t('Contest Playbooks', 'Cẩm nang thi đấu'), href: 'practice/contest-playbooks/', kind: 'result' }, why: t('then Mixed Rounds', 'sau đó là các vòng tổng hợp') },
			{ when: t('I struggle with retrieval or implementation under pressure', 'Tôi khó nhớ lại hoặc cài đặt chậm khi bị áp lực'), then: { text: t('Build Kit / Notebook', 'Bộ cài đặt / Sổ tay'), href: 'docs/build-kit/', kind: 'result' } },
		],
	},

	'start-here-default-rail': {
		type: 'flow',
		title: t('One calm beginner rail', 'Một lộ trình nhẹ nhàng cho người mới'),
		steps: [
			{ text: t('New to CP or unsure where to begin', 'Mới học lập trình thi đấu hoặc chưa biết bắt đầu từ đâu'), kind: 'start' },
			{ text: t('Foundations overview', 'Tổng quan Nền tảng'), href: 'topics/foundations/' },
			{ text: t('First 3 pages, then the first 3 repo notes', '3 trang đầu tiên, rồi 3 ghi chú bài giải đầu tiên') },
			{ text: t('Foundations cheatsheet — only when you forget something', 'Bảng tóm tắt Nền tảng — chỉ khi bạn quên điều gì đó'), href: 'notebook/foundations-cheatsheet/' },
			{ text: t('Foundations ladders', 'Thang bài tập Nền tảng'), href: 'practice/ladders/foundations/' },
			{ text: t('Then branch out to Data Structures', 'Sau đó rẽ sang Cấu trúc dữ liệu'), href: 'topics/data-structures/', kind: 'result' },
		],
		aside: { text: t('Ignore for now: topic maps, mixed rounds, advanced topics, playbooks', 'Tạm bỏ qua: bản đồ chủ đề, vòng tổng hợp, chủ đề nâng cao, cẩm nang thi'), kind: 'aside' },
	},
};
