/**
 * The "stuck → try this move" chooser of the hub page, as a DecisionTree spec (rendered by
 * components/visual/decision-tree/DecisionTree.astro with spec={stuckTree}). Leaves name existing topic
 * pages only; the moves whose own pages are planned (wave 2) point to the closest existing page and say so
 * in the note. tree.test.ts checks that every leaf is a page on disk.
 */
import { t, type DecisionTreeSpec } from '../../visual/decision-tree/types';

const planned = (en: string, vi: string) => t(`Own page planned: ${en}.`, `Trang riêng sắp có: ${vi}.`);

export const stuckTree: DecisionTreeSpec = {
	area: 'foundations',
	title: t('Stuck? Which move to try', 'Bí rồi? Thử bước nào'),
	lead: t(
		'Pick the first answer that matches what you see in the statement, then open the page.',
		'Chọn câu trả lời đầu tiên khớp với điều bạn thấy trong đề, rồi mở trang tương ứng.',
	),
	root: {
		q: t('What makes you stuck?', 'Bạn đang bí ở đâu?'),
		answers: [
			{
				a: t('The statement looks like nothing I know', 'Đề bài không giống bài nào bạn biết'),
				to: {
					q: t('Can you rewrite it?', 'Có viết lại đề được không?'),
					answers: [
						{
							a: t('A condition mixes values and positions, or |x| + |y|', 'Điều kiện trộn giá trị với vị trí, hoặc có |x| + |y|'),
							to: { topics: ['foundations/thinking/reformulation', 'geometry/manhattan-distance'], note: t('a[i] − i, x + y and x − y, P[r] − P[l−1]', 'a[i] − i, x + y và x − y, P[r] − P[l−1]') },
						},
						{
							a: t('A story about people, roads or time slots', 'Một câu chuyện về người, đường đi hay khung giờ'),
							to: { topics: ['foundations/thinking/reformulation', 'graphs/graph-modeling'], note: t('Name the graph or the intervals.', 'Gọi tên đồ thị hoặc các đoạn.') },
						},
						{
							a: t('I see no structure yet', 'Chưa thấy cấu trúc gì'),
							to: {
								topics: ['foundations/recursion-backtracking'],
								note: planned('Small Cases And Patterns (brute-force n ≤ 8, print, look)', 'Thử trường hợp nhỏ và tìm quy luật (vét cạn n ≤ 8, in ra, quan sát)'),
							},
						},
					],
				},
			},
			{
				a: t('A sum or count over all subarrays, pairs, paths or subsets', 'Tính tổng hoặc đếm trên mọi đoạn con, cặp, đường đi, tập con'),
				to: {
					q: t('What is easy to count?', 'Cái gì dễ đếm?'),
					answers: [
						{ a: t('How many structures one element belongs to', 'Một phần tử thuộc bao nhiêu cấu trúc'), to: { topics: ['foundations/thinking/contribution-technique'] } },
						{
							a: t('The bad cases, not the good ones', 'Các trường hợp xấu, không phải trường hợp tốt'),
							to: { topics: ['foundations/thinking/complement-and-reverse', 'combinatorics/inclusion-exclusion'] },
						},
						{
							a: t('Once one index is fixed, the rest is a lookup', 'Cố định một chỉ số thì phần còn lại chỉ là tra cứu'),
							to: { topics: ['foundations/thinking/fix-one-variable'] },
						},
					],
				},
			},
			{
				a: t('Too many combinations: O(n²) or worse', 'Quá nhiều tổ hợp: O(n²) hoặc tệ hơn'),
				to: {
					q: t('What makes the rest easy?', 'Điều gì làm phần còn lại trở nên dễ?'),
					answers: [
						{
							a: t('Fixing one index, the maximum or the answer value', 'Cố định một chỉ số, phần tử lớn nhất hoặc giá trị đáp án'),
							to: { topics: ['foundations/thinking/fix-one-variable', 'foundations/patterns/two-pointers'] },
						},
						{ a: t('Splitting the input into two halves', 'Chia đầu vào thành hai nửa'), to: { topics: ['advanced/meet-in-the-middle'] } },
					],
				},
			},
			{
				a: t('Operations, deletions or a process in time', 'Các thao tác, phép xóa hoặc một quá trình theo thời gian'),
				to: {
					q: t('What is the question about the process?', 'Đề hỏi gì về quá trình đó?'),
					answers: [
						{
							a: t('Its state after deletions, or from the end backwards', 'Trạng thái sau các phép xóa, hoặc đi ngược từ cuối'),
							to: { topics: ['foundations/thinking/complement-and-reverse', 'data-structures/offline-tricks'] },
						},
						{
							a: t('Does it stop? What can never be reached?', 'Có dừng không? Trạng thái nào không bao giờ đạt được?'),
							to: { topics: ['foundations/reasoning'], note: planned('Invariants And Monovariants', 'Bất biến và đại lượng đơn điệu') },
						},
					],
				},
			},
			{
				a: t('Choose the best order or the best subset', 'Chọn thứ tự tốt nhất hoặc tập con tốt nhất'),
				to: {
					q: t('What do you need?', 'Bạn cần gì?'),
					answers: [
						{
							a: t('Prove or break a greedy rule', 'Chứng minh hoặc bác bỏ một luật tham lam'),
							to: {
								topics: ['greedy/scheduling-exchange-arguments'],
								note: planned('Greedy Proofs And Counterexamples', 'Chứng minh tham lam và phản ví dụ'),
							},
						},
						{
							a: t('A bound: "there is always…", "at least…"', 'Một cận: "luôn tồn tại…", "ít nhất…"'),
							to: { topics: ['foundations/reasoning'], note: planned('Extremal And Pigeonhole', 'Nguyên lý cực hạn và Dirichlet') },
						},
					],
				},
			},
			{
				a: t('"Print any valid answer", or many look-alike cases', '"In ra một đáp án hợp lệ bất kỳ", hoặc nhiều trường hợp giống nhau'),
				to: { topics: ['advanced/constructive'], note: planned('Symmetry And Casework', 'Đối xứng và chia trường hợp') },
			},
			{
				a: t('The judge answers my questions', 'Trình chấm trả lời câu hỏi của bạn'),
				to: { topics: ['advanced/interactive-problems'] },
			},
		],
	},
};
