/**
 * One decision tree per area overview page. Each one is built from the area page's own "Main Choice" /
 * "Start With One Route" guidance and the "Use when" line of each topic page it points to.
 * Usage in MDX: <DecisionTree name="graphs" />. trees.test.ts checks that every leaf is a real topic page.
 */
import { t, type DecisionTreeSpec } from './types';

export const trees: Record<string, DecisionTreeSpec> = {
	// ------------------------------------------------------------------ foundations
	foundations: {
		area: 'foundations',
		title: t('Which pattern does this problem want?', 'Bài này cần kỹ thuật nào?'),
		lead: t(
			'Start at the top, pick the answer that matches the statement, and follow it to a page.',
			'Bắt đầu từ trên cùng, chọn câu trả lời khớp với đề bài rồi đi theo nó tới một trang.',
		),
		root: {
			q: t('What does the statement look like?', 'Đề bài trông như thế nào?'),
			answers: [
				{
					a: t('An array, then many range questions or range updates', 'Một mảng, rồi rất nhiều truy vấn hoặc cập nhật trên đoạn'),
					to: {
						q: t('What happens between the questions?', 'Giữa các truy vấn có gì thay đổi?'),
						answers: [
							{
								a: t('Nothing: the array never changes', 'Không gì cả: mảng không bao giờ đổi'),
								to: { topics: ['foundations/patterns/prefix-sums'], note: t('sum of [l, r] = pref[r] − pref[l−1]', 'tổng [l, r] = pref[r] − pref[l−1]') },
							},
							{
								a: t('Range adds first, the array is read once at the end', 'Cộng trên đoạn trước, cuối cùng mới đọc mảng một lần'),
								to: { topics: ['foundations/patterns/difference-arrays'] },
							},
							{
								a: t('Updates and questions are mixed', 'Cập nhật và truy vấn xen kẽ nhau'),
								to: {
									topics: ['data-structures/fenwick-tree', 'data-structures/segment-tree'],
									note: t('This is a data-structures job.', 'Đây là việc của cấu trúc dữ liệu.'),
								},
							},
						],
					},
				},
				{
					a: t('"Find the minimum x such that …" or "the maximum x for which …"', '"Tìm x nhỏ nhất sao cho …" hoặc "x lớn nhất mà …"'),
					to: {
						q: t('As x grows, does "x works" flip from no to yes exactly once?', 'Khi x tăng, "x thỏa" có đổi từ không sang có đúng một lần?'),
						answers: [
							{ a: t('Yes, it flips once', 'Có, đổi đúng một lần'), to: { topics: ['foundations/patterns/binary-search'] } },
							{
								a: t('No, but the cost goes down, then up', 'Không, nhưng chi phí giảm rồi tăng'),
								to: { topics: ['foundations/patterns/ternary-search'] },
							},
							{
								a: t('Neither, or I am not sure', 'Không phải cả hai, hoặc mình chưa chắc'),
								to: { topics: ['foundations/reasoning'], note: t('Prove the property before you search.', 'Chứng minh tính chất trước khi tìm kiếm.') },
							},
						],
					},
				},
				{
					a: t('Contiguous subarrays, or pairs in a sorted array', 'Đoạn con liên tiếp, hoặc cặp phần tử trong mảng đã sắp xếp'),
					to: {
						q: t('Does shrinking a valid window keep it valid?', 'Thu nhỏ một cửa sổ hợp lệ thì nó vẫn hợp lệ chứ?'),
						answers: [
							{ a: t('Yes, validity is monotone', 'Có, tính hợp lệ là đơn điệu'), to: { topics: ['foundations/patterns/two-pointers'] } },
							{
								a: t('No (negative values, "sum exactly k")', 'Không (có số âm, "tổng đúng bằng k")'),
								to: { topics: ['foundations/patterns/prefix-sums'], note: t('Count equal prefix sums with a map.', 'Đếm các tổng tiền tố bằng nhau bằng map.') },
							},
						],
					},
				},
				{
					a: t('Small limits: act it out, or try every choice', 'Giới hạn nhỏ: làm đúng theo đề, hoặc thử mọi lựa chọn'),
					to: {
						q: t('What do you have to try?', 'Bạn cần thử những gì?'),
						answers: [
							{
								a: t('The steps the statement describes, or every value of a few loop variables', 'Các bước đề mô tả, hoặc mọi giá trị của vài biến lặp'),
								to: { topics: ['foundations/simulation-complete-search'] },
							},
							{ a: t('Every subset of the items, n up to about 20', 'Mọi tập con của các phần tử, n khoảng 20'), to: { topics: ['foundations/bit-tricks'] } },
							{
								a: t('A value for each position, with pruning', 'Một giá trị cho từng vị trí, có cắt nhánh'),
								to: { topics: ['foundations/recursion-backtracking'] },
							},
						],
					},
				},
				{
					a: t('Only the order of the values matters', 'Chỉ thứ tự của các giá trị là quan trọng'),
					to: {
						q: t('Do you need the whole order, or one position in it?', 'Bạn cần cả thứ tự, hay chỉ một vị trí trong đó?'),
						answers: [
							{ a: t('The whole order, or "earliest first"', 'Cả thứ tự, hoặc "sớm nhất trước"'), to: { topics: ['foundations/patterns/sorting'] } },
							{
								a: t('Only the median or the k-th value', 'Chỉ trung vị hoặc giá trị thứ k'),
								to: { topics: ['foundations/selection-median-finding'] },
							},
						],
					},
				},
				{
					a: t('None of these: you know the tools, but no idea comes', 'Không cái nào: bạn biết các công cụ nhưng chưa nghĩ ra ý'),
					to: {
						q: t('What does the statement give you?', 'Đề bài cho bạn điều gì?'),
						hint: t('These are problem-solving moves, not algorithms.', 'Đây là các bước suy nghĩ, không phải thuật toán.'),
						answers: [
							{
								a: t('One number n, one answer for each n', 'Một số n, mỗi n một đáp án'),
								to: { topics: ['foundations/thinking/small-cases-and-patterns'], note: t('Tabulate n = 1..8 with a brute force.', 'Lập bảng n = 1..8 bằng vét cạn.') },
							},
							{
								a: t('A move repeated any number of times: reachable? does it stop?', 'Một thao tác lặp tùy ý: tới được không? có dừng không?'),
								to: { topics: ['foundations/thinking/invariants-monovariants'] },
							},
							{
								a: t('"Does it always exist?", or two limits that do not match', '"Có luôn tồn tại không?", hoặc hai giới hạn lệch nhau'),
								to: { topics: ['foundations/thinking/extremal-and-pigeonhole'] },
							},
							{
								a: t('Look-alike cases: rows or columns, two roles, the parity of n', 'Các trường hợp giống nhau: hàng hay cột, hai vai, tính chẵn lẻ của n'),
								to: { topics: ['foundations/thinking/symmetry-and-casework'] },
							},
							{
								a: t('A greedy rule you cannot prove', 'Một quy tắc tham lam bạn chưa chứng minh được'),
								to: { topics: ['foundations/thinking/greedy-proofs-and-counterexamples'] },
							},
							{
								a: t('Something else', 'Điều khác'),
								to: { topics: ['foundations/thinking'] },
							},
						],
					},
				},
			],
		},
	},

	// ------------------------------------------------------------------ data structures
	'data-structures': {
		area: 'data-structures',
		title: t('The lightest tool that works', 'Công cụ nhẹ nhất mà vẫn đủ dùng'),
		lead: t(
			'Most data-structure mistakes come from a tool heavier than the problem needs. Stop at the first page that fits.',
			'Phần lớn lỗi về cấu trúc dữ liệu đến từ việc dùng công cụ nặng hơn mức cần. Dừng ở trang đầu tiên vừa đủ.',
		),
		root: {
			q: t('What state do you keep between the questions?', 'Giữa các truy vấn, bạn cần giữ trạng thái gì?'),
			answers: [
				{
					a: t('Groups that merge: "are u and v connected?"', 'Các nhóm được gộp lại: "u và v có cùng nhóm?"'),
					to: {
						q: t('Are merges ever undone?', 'Có phép gộp nào bị hủy không?'),
						answers: [
							{ a: t('No, groups only grow', 'Không, nhóm chỉ lớn dần'), to: { topics: ['data-structures/dsu'] } },
							{ a: t('Yes, edges are also removed (offline)', 'Có, cạnh còn bị xóa (offline)'), to: { topics: ['data-structures/dsu-rollback'] } },
						],
					},
				},
				{
					a: t('An array with range queries', 'Một mảng với các truy vấn trên đoạn'),
					to: {
						q: t('How does the array change?', 'Mảng thay đổi thế nào?'),
						answers: [
							{
								a: t('Never', 'Không bao giờ'),
								to: {
									q: t('What do you ask about a range?', 'Bạn hỏi gì về một đoạn?'),
									answers: [
										{ a: t('A sum or a count', 'Tổng hoặc số lượng'), to: { topics: ['foundations/patterns/prefix-sums'] } },
										{ a: t('min, max or gcd', 'min, max hoặc gcd'), to: { topics: ['data-structures/sparse-table'] } },
										{
											a: t('The min of every subarray, or split at the minimum', 'Min của mọi đoạn con, hoặc tách tại phần tử nhỏ nhất'),
											to: { topics: ['data-structures/cartesian-tree-rmq'] },
										},
										{ a: t('The k-th smallest value in [l, r]', 'Giá trị nhỏ thứ k trong [l, r]'), to: { topics: ['data-structures/wavelet-tree', 'data-structures/persistent-data-structures'] } },
										{
											a: t('Distinct values, all queries known first', 'Số giá trị phân biệt, biết trước mọi truy vấn'),
											to: { topics: ['data-structures/mos-algorithm', 'data-structures/offline-tricks'] },
										},
									],
								},
							},
							{
								a: t('Point updates', 'Cập nhật từng điểm'),
								to: {
									q: t('Is the answer a sum that can be undone by subtraction?', 'Đáp án là một tổng có thể "trừ ngược" được?'),
									answers: [
										{ a: t('Yes', 'Có'), to: { topics: ['data-structures/fenwick-tree'] } },
										{ a: t('No: min, max, or a custom merge', 'Không: min, max hoặc phép gộp tự định nghĩa'), to: { topics: ['data-structures/segment-tree'] } },
									],
								},
							},
							{
								a: t('Range updates too', 'Cả cập nhật trên đoạn'),
								to: {
									topics: ['data-structures/lazy-segment-tree', 'data-structures/segment-tree-beats'],
									note: t('Range chmin ("cap at x")? Then segment tree beats.', 'Gán min trên đoạn ("chặn trên bởi x")? Dùng segment tree beats.'),
								},
							},
						],
					},
				},
				{
					a: t('A changing set of values, questions about their order', 'Một tập giá trị thay đổi, hỏi về thứ tự của chúng'),
					to: {
						q: t('What do you ask the set?', 'Bạn hỏi gì về tập đó?'),
						answers: [
							{ a: t('The minimum, or the nearest value to x', 'Giá trị nhỏ nhất, hoặc giá trị gần x nhất'), to: { topics: ['data-structures/heaps-and-ordered-sets'] } },
							{ a: t('The rank of x, or the k-th element', 'Thứ hạng của x, hoặc phần tử thứ k'), to: { topics: ['data-structures/pbds-order-statistics'] } },
							{ a: t('The best xor partner of x', 'Phần tử xor với x lớn nhất'), to: { topics: ['data-structures/binary-trie-xor'] } },
						],
					},
				},
				{
					a: t('One scan: the nearest smaller element, or a window minimum', 'Một lần quét: phần tử nhỏ hơn gần nhất, hoặc min của cửa sổ'),
					to: { topics: ['data-structures/monotonic-stack-queue'] },
				},
				{
					a: t('A sequence edited by position: cut, paste, reverse', 'Một dãy bị sửa theo vị trí: cắt, dán, đảo ngược'),
					to: { topics: ['data-structures/treap-implicit', 'data-structures/splay-tree'] },
				},
				{
					a: t('Counts by key, keys too large for an array', 'Đếm theo khóa, khóa quá lớn để làm chỉ số mảng'),
					to: { topics: ['data-structures/hash-tables-universal-perfect'] },
				},
			],
		},
	},

	// ------------------------------------------------------------------ graphs
	graphs: {
		area: 'graphs',
		title: t('What does the statement really ask?', 'Đề bài thực sự hỏi gì?'),
		lead: t(
			'Decide the branch first (routes, trees, flow or pairing), then the page inside it.',
			'Chọn nhánh trước (đường đi, cây, luồng hay ghép cặp), rồi mới chọn trang trong nhánh đó.',
		),
		root: {
			q: t('What is the question about?', 'Câu hỏi xoay quanh điều gì?'),
			answers: [
				{
					a: t('Routes, reachability or an order of the vertices', 'Đường đi, khả năng đến được, hoặc một thứ tự các đỉnh'),
					to: {
						q: t('What exactly must you find?', 'Chính xác thì bạn cần tìm gì?'),
						answers: [
							{ a: t('The fewest moves, all edges equal', 'Ít bước nhất, mọi cạnh như nhau'), to: { topics: ['graphs/bfs-dfs'] } },
							{ a: t('The cheapest route, edges have weights', 'Đường rẻ nhất, cạnh có trọng số'), to: { topics: ['graphs/shortest-paths'] } },
							{ a: t('Connect everything at minimum total cost', 'Nối tất cả với tổng chi phí nhỏ nhất'), to: { topics: ['graphs/mst'] } },
							{ a: t('An order that respects dependencies', 'Một thứ tự tôn trọng các ràng buộc phụ thuộc'), to: { topics: ['graphs/scc-toposort'] } },
							{ a: t('Two options per item, rules on pairs', 'Mỗi phần tử có hai lựa chọn, có luật theo từng cặp'), to: { topics: ['graphs/two-sat'] } },
							{ a: t('A walk that uses every edge once', 'Một đường đi qua mỗi cạnh đúng một lần'), to: { topics: ['graphs/eulerian-path-cycle'] } },
						],
					},
				},
				{
					a: t('Paths and subtrees of a tree', 'Đường đi và cây con trên một cây'),
					to: {
						q: t('Which tree question?', 'Câu hỏi nào trên cây?'),
						answers: [
							{ a: t('Distance, or the lowest common ancestor', 'Khoảng cách, hoặc tổ tiên chung gần nhất'), to: { topics: ['graphs/lca'] } },
							{ a: t('Update or sum a whole subtree', 'Cập nhật hoặc tính tổng cả một cây con'), to: { topics: ['graphs/euler-tour-subtree'] } },
							{ a: t('Update or query along a path', 'Cập nhật hoặc truy vấn dọc một đường đi'), to: { topics: ['graphs/hld'] } },
							{ a: t('Count all paths with some property', 'Đếm mọi đường đi có một tính chất'), to: { topics: ['graphs/centroid-decomposition'] } },
							{ a: t('One best value per vertex, from its children', 'Một giá trị tốt nhất cho mỗi đỉnh, tính từ các con'), to: { topics: ['dp/tree-dp'] } },
						],
					},
				},
				{
					a: t('How much can pass, or the cheapest way to separate', 'Đẩy được bao nhiêu, hoặc cách tách rẻ nhất'),
					to: {
						q: t('Send, cut, or send with a price?', 'Đẩy luồng, cắt, hay đẩy có tính phí?'),
						answers: [
							{ a: t('The most that can be sent from s to t', 'Lượng lớn nhất đi được từ s tới t'), to: { topics: ['graphs/flow'] } },
							{ a: t('Pick a set; pay for every broken rule', 'Chọn một tập; trả phí cho mỗi luật bị vi phạm'), to: { topics: ['graphs/min-cut-modeling'] } },
							{ a: t('Each unit of flow has a cost', 'Mỗi đơn vị luồng có chi phí'), to: { topics: ['graphs/min-cost-flow'] } },
						],
					},
				},
				{
					a: t('Pairing things up', 'Ghép các thứ thành từng cặp'),
					to: {
						q: t('What kind of pairing?', 'Ghép cặp kiểu gì?'),
						answers: [
							{ a: t('Most pairs, two sides', 'Nhiều cặp nhất, có hai phía'), to: { topics: ['graphs/matching'] } },
							{ a: t('Cheapest one-to-one assignment', 'Phân công một-một rẻ nhất'), to: { topics: ['graphs/hungarian-assignment'] } },
							{ a: t('Preferences, and no pair wants to swap', 'Có thứ tự ưu tiên, không cặp nào muốn đổi'), to: { topics: ['graphs/stable-marriage'] } },
							{ a: t('Any graph, not two sides', 'Đồ thị bất kỳ, không chia hai phía'), to: { topics: ['graphs/general-matching'] } },
						],
					},
				},
				{
					a: t('Small patterns: triangles, 4-cycles or small cliques', 'Mẫu nhỏ: tam giác, chu trình độ dài 4 hoặc clique nhỏ'),
					to: { topics: ['graphs/triangle-counting'], note: t('Orient every edge from low to high degree.', 'Hướng mỗi cạnh từ đỉnh bậc thấp sang bậc cao.') },
				},
				{
					a: t('A special shape of graph', 'Đồ thị có hình dạng đặc biệt'),
					to: {
						q: t('Which shape?', 'Hình dạng nào?'),
						answers: [
							{ a: t('Drawn without crossings; count regions', 'Vẽ được không cắt nhau; đếm vùng'), to: { topics: ['graphs/planar-graphs'] } },
							{ a: t('Built in series and in parallel between s and t', 'Ghép nối tiếp và song song giữa s và t'), to: { topics: ['graphs/series-parallel-graphs'] } },
						],
					},
				},
				{
					a: t('Not sure it is a graph at all', 'Chưa chắc đây có phải bài đồ thị'),
					to: { topics: ['graphs/graph-modeling'], note: t('Name the vertices and the edges first.', 'Gọi tên đỉnh và cạnh trước đã.') },
				},
			],
		},
	},

	// ------------------------------------------------------------------ dp
	dp: {
		area: 'dp',
		title: t('Which DP shape?', 'Quy hoạch động dạng nào?'),
		lead: t(
			'The state follows the shape of the input. Find the shape, then make the slow DP fast only if you must.',
			'Trạng thái đi theo hình dạng của dữ liệu vào. Tìm ra hình dạng đó, rồi chỉ tối ưu khi thật sự cần.',
		),
		root: {
			q: t('Can you already write a correct but slow DP?', 'Bạn đã viết được một DP đúng nhưng chậm chưa?'),
			answers: [
				{
					a: t('Not yet: I need the state', 'Chưa: mình cần tìm trạng thái'),
					to: {
						q: t('What does the state follow?', 'Trạng thái bám theo cái gì?'),
						answers: [
							{
								a: t('A prefix of one sequence', 'Một tiền tố của một dãy'),
								to: {
									q: t('Which kind of choice?', 'Kiểu lựa chọn nào?'),
									answers: [
										{ a: t('Items that fill a capacity', 'Các món đồ lấp một sức chứa'), to: { topics: ['dp/knapsack-family'] } },
										{ a: t('The longest increasing chain', 'Dãy con tăng dài nhất'), to: { topics: ['dp/longest-increasing-subsequence'] } },
										{ a: t('Something else', 'Thứ khác'), to: { topics: ['dp/foundations'] } },
									],
								},
							},
							{ a: t('Two strings or sequences', 'Hai xâu hoặc hai dãy'), to: { topics: ['dp/sequence-alignment-lcs-edit-distance'] } },
							{ a: t('A subset of at most about 20 items', 'Một tập con của khoảng 20 phần tử trở xuống'), to: { topics: ['dp/bitmask-dp'] } },
							{ a: t('A rooted tree', 'Một cây có gốc'), to: { topics: ['dp/tree-dp'] } },
							{ a: t('A range [l, r] built from smaller ranges', 'Một đoạn [l, r] ghép từ các đoạn nhỏ hơn'), to: { topics: ['dp/interval-dp'] } },
							{ a: t('The digits of numbers up to 10^18', 'Các chữ số của số lên tới 10^18'), to: { topics: ['dp/digit-dp'] } },
							{ a: t('A narrow grid filled cell by cell', 'Một lưới hẹp được lấp từng ô'), to: { topics: ['dp/broken-profile'] } },
						],
					},
				},
				{
					a: t('Yes, but the transition is too slow', 'Rồi, nhưng bước chuyển quá chậm'),
					to: {
						q: t('What does the slow transition look like?', 'Bước chuyển chậm trông như thế nào?'),
						answers: [
							{
								a: t('The best split point only moves forward', 'Điểm chia tốt nhất chỉ tiến về phía trước'),
								to: { topics: ['dp/divide-and-conquer-dp', 'dp/knuth-optimization'] },
							},
							{ a: t('A minimum over lines a·x + b', 'Lấy min trên các đường thẳng a·x + b'), to: { topics: ['dp/cht-li-chao'] } },
							{ a: t('A sum over all submasks', 'Tổng trên mọi mặt nạ con'), to: { topics: ['dp/sos-dp'] } },
							{ a: t('Exactly K pieces, the cost is convex in K', 'Đúng K phần, chi phí lồi theo K'), to: { topics: ['dp/lagrangian-relaxation'] } },
							{ a: t('Penalties like |x − a| on a convex function', 'Phạt kiểu |x − a| trên một hàm lồi'), to: { topics: ['dp/slope-trick'] } },
							{ a: t('Yes/no states that fit in machine words', 'Trạng thái đúng/sai gói gọn trong từ máy'), to: { topics: ['dp/bit-parallelism'] } },
						],
					},
				},
				{
					a: t('A greedy rule looks tempting', 'Một luật tham lam trông hấp dẫn'),
					to: {
						topics: ['dp/foundations', 'greedy'],
						note: t('Coins 1, 3, 4 for 6: greedy says 4+1+1, DP finds 3+3.', 'Xu 1, 3, 4 để đổi 6: tham lam ra 4+1+1, DP tìm được 3+3.'),
					},
				},
			],
		},
	},

	// ------------------------------------------------------------------ greedy
	greedy: {
		area: 'greedy',
		title: t('Is there a safe greedy here?', 'Có cách tham lam an toàn không?'),
		lead: t('A greedy is only as good as its proof. Each leaf is a pattern with a known proof.', 'Tham lam chỉ tốt khi có chứng minh. Mỗi lá là một mẫu đã có chứng minh.'),
		root: {
			q: t('What does the statement look like?', 'Đề bài trông như thế nào?'),
			answers: [
				{
					a: t('Pick items one by one; the best one still available looks right', 'Chọn từng phần tử; phần tử tốt nhất còn lại trông là đúng'),
					to: { topics: ['greedy/greedy-foundations'], note: t('Six patterns, and when DP must take over.', 'Sáu mẫu, và khi nào phải chuyển sang DP.') },
				},
				{
					a: t('Jobs with lengths and deadlines, or intervals, on one machine', 'Các việc có thời lượng và hạn chót, hoặc các khoảng, trên một máy'),
					to: { topics: ['greedy/scheduling-exchange-arguments'], note: t('Proof: swap two neighbors, nothing gets worse.', 'Chứng minh: đổi chỗ hai việc kề nhau, không gì tệ hơn.') },
				},
				{
					a: t('Items in order; every prefix must stay feasible', 'Các phần tử theo thứ tự; mọi tiền tố phải luôn hợp lệ'),
					to: { topics: ['greedy/prefix-constraints'], note: t('Broken prefix? Give back the worst item kept.', 'Tiền tố hỏng? Trả lại phần tử tệ nhất đã giữ.') },
				},
				{
					a: t('Merge two at a time; each merge costs the total weight', 'Gộp hai phần một lần; mỗi lần gộp tốn tổng trọng lượng'),
					to: { topics: ['greedy/huffman-data-compression'] },
				},
				{
					a: t('Choose a set under two kinds of independence rules', 'Chọn một tập thỏa hai loại luật độc lập'),
					to: { topics: ['advanced/matroid-intersection'] },
				},
				{
					a: t('A local choice looks good, but I cannot prove it', 'Một lựa chọn cục bộ trông ổn, nhưng mình chưa chứng minh được'),
					to: {
						q: t('Does a tiny brute force find a counterexample?', 'Vét cạn trên test nhỏ có tìm ra phản ví dụ không?'),
						answers: [
							{ a: t('Yes, greedy fails', 'Có, tham lam sai'), to: { topics: ['dp/foundations'], note: t('Keep every option: that is DP.', 'Giữ lại mọi lựa chọn: đó chính là DP.') } },
							{
								a: t('No, but I still have no proof', 'Không, nhưng vẫn chưa có chứng minh'),
								to: { topics: ['foundations/thinking/greedy-proofs-and-counterexamples', 'foundations/reasoning'] },
							},
						],
					},
				},
			],
		},
	},

	// ------------------------------------------------------------------ math
	math: {
		area: 'math',
		title: t('Which math tool unblocks you?', 'Công cụ toán nào gỡ được bài này?'),
		lead: t(
			'Learn the chain number theory basics → GCD → modular arithmetic first; most leaves below rest on it.',
			'Hãy học chuỗi số học cơ bản → GCD → số học đồng dư trước; phần lớn các lá bên dưới dựa trên nó.',
		),
		root: {
			q: t('What blocks the brute force?', 'Điều gì chặn lời giải vét cạn?'),
			answers: [
				{
					a: t('Divisors, primes, a gcd or fractions', 'Ước, số nguyên tố, gcd hoặc phân số'),
					to: {
						q: t('What exactly do you need?', 'Chính xác thì bạn cần gì?'),
						answers: [
							{ a: t('Many numbers up to about 10^7', 'Nhiều số, tới khoảng 10^7'), to: { topics: ['math/number-theory-basics'] } },
							{ a: t('gcd, lcm, or ax + by = c', 'gcd, lcm, hoặc ax + by = c'), to: { topics: ['math/gcd-lcm'] } },
							{ a: t('One number up to 10^18: prime? factors?', 'Một số tới 10^18: có nguyên tố không? phân tích ra sao?'), to: { topics: ['math/primality-testing', 'math/pollard-rho'] } },
							{
								a: t('The best fraction with a bounded denominator', 'Phân số tốt nhất có mẫu bị chặn'),
								to: { topics: ['math/continued-fractions-stern-brocot'] },
							},
							{ a: t('A sum of ⌊(a·i + b) / m⌋ over a huge range', 'Tổng ⌊(a·i + b) / m⌋ trên một khoảng rất lớn'), to: { topics: ['math/floor-sum'] } },
						],
					},
				},
				{
					a: t('"Print the answer modulo p"', '"In đáp án theo modulo p"'),
					to: {
						q: t('What must you do modulo p?', 'Bạn cần làm gì theo modulo p?'),
						answers: [
							{ a: t('+ − ×, powers and division', '+ − ×, lũy thừa và phép chia'), to: { topics: ['math/modular-arithmetic'] } },
							{ a: t('Satisfy several congruences at once', 'Thỏa nhiều phương trình đồng dư cùng lúc'), to: { topics: ['math/chinese-remainder'] } },
							{ a: t('C(n, k) with n huge and p small', 'C(n, k) với n rất lớn và p nhỏ'), to: { topics: ['math/lucas-theorem'] } },
							{ a: t('Solve a^x ≡ b for x', 'Giải a^x ≡ b để tìm x'), to: { topics: ['math/bsgs-discrete-log'] } },
						],
					},
				},
				{
					a: t('A recurrence, with n up to 10^18', 'Một công thức truy hồi, n tới 10^18'),
					to: {
						q: t('Do you know the recurrence?', 'Bạn đã biết công thức truy hồi chưa?'),
						answers: [
							{ a: t('Yes', 'Rồi'), to: { topics: ['math/linear-recurrence'] } },
							{ a: t('Only the first terms', 'Chỉ biết vài số hạng đầu'), to: { topics: ['math/berlekamp-massey-kitamasa'] } },
						],
					},
				},
				{
					a: t('A system of linear equations', 'Một hệ phương trình tuyến tính'),
					to: {
						q: t('Over which numbers?', 'Trên tập số nào?'),
						answers: [
							{ a: t('Real numbers or modulo p', 'Số thực hoặc modulo p'), to: { topics: ['math/gaussian-elimination'] } },
							{ a: t('Bits, combined with xor', 'Các bit, kết hợp bằng xor'), to: { topics: ['math/xor-basis'] } },
						],
					},
				},
				{ a: t('Who wins with perfect play?', 'Ai thắng nếu cả hai chơi tối ưu?'), to: { topics: ['math/game-theory'] } },
				{ a: t('An expected value or a probability', 'Một kỳ vọng hoặc một xác suất'), to: { topics: ['math/probability'] } },
				{ a: t('Multiply two polynomials (a convolution)', 'Nhân hai đa thức (một phép tích chập)'), to: { topics: ['math/fft-ntt'] } },
				{
					a: t('Sum a multiplicative function up to 10^10 or more', 'Tính tổng một hàm nhân tính tới 10^10 hoặc hơn'),
					to: { topics: ['math/dirichlet-prefix-sums', 'math/min25-du-jiao'] },
				},
			],
		},
	},

	// ------------------------------------------------------------------ combinatorics
	combinatorics: {
		area: 'combinatorics',
		title: t('What are you counting?', 'Bạn đang đếm cái gì?'),
		lead: t(
			'For plain counting, answer the four questions: are the boxes identical, does order matter, may items repeat?',
			'Với bài đếm thuần túy, trả lời lần lượt: các hộp có giống nhau không, thứ tự có quan trọng không, có được lặp không?',
		),
		root: {
			q: t('What kind of object do you count?', 'Bạn đếm loại đối tượng nào?'),
			answers: [
				{
					a: t('Selections, arrangements or distributions', 'Cách chọn, cách sắp xếp hoặc cách chia'),
					to: {
						q: t('Are the boxes (or groups) identical?', 'Các hộp (hoặc nhóm) có giống hệt nhau không?'),
						answers: [
							{
								a: t('Yes', 'Có'),
								to: { topics: ['combinatorics/special-counting-sequences'], note: t('Stirling numbers and partitions.', 'Số Stirling và phân hoạch.') },
							},
							{
								a: t('No', 'Không'),
								to: {
									q: t('Does the order of the chosen items matter?', 'Thứ tự các phần tử được chọn có quan trọng không?'),
									answers: [
										{
											a: t('Yes', 'Có'),
											to: {
												q: t('May an item be used again?', 'Một phần tử có được dùng lại không?'),
												answers: [
													{ a: t('Yes', 'Có'), to: { topics: ['combinatorics/counting-basics'], note: t('nᵏ ways', 'nᵏ cách') } },
													{ a: t('No', 'Không'), to: { topics: ['combinatorics/counting-basics'], note: t('P(n, k) = n! / (n − k)!', 'P(n, k) = n! / (n − k)!') } },
												],
											},
										},
										{
											a: t('No', 'Không'),
											to: {
												q: t('May an item be used again?', 'Một phần tử có được dùng lại không?'),
												answers: [
													{
														a: t('Yes', 'Có'),
														to: { topics: ['combinatorics/counting-basics'], note: t('Stars and bars: C(n + k − 1, k)', 'Chia kẹo (stars and bars): C(n + k − 1, k)') },
													},
													{ a: t('No', 'Không'), to: { topics: ['combinatorics/counting-basics'], note: t('C(n, k)', 'C(n, k)') } },
												],
											},
										},
									],
								},
							},
						],
					},
				},
				{
					a: t('Distributions with an upper bound per part', 'Cách chia có giới hạn trên cho mỗi phần'),
					to: { topics: ['combinatorics/bounded-compositions'] },
				},
				{
					a: t('Objects with "none of" or "at least one" conditions', 'Đối tượng có điều kiện "không cái nào" hoặc "ít nhất một"'),
					to: { topics: ['combinatorics/inclusion-exclusion'] },
				},
				{
					a: t('Patterns that are the same up to rotation or reflection', 'Mẫu được coi là giống nhau khi xoay hoặc lật'),
					to: { topics: ['combinatorics/burnside-polya'] },
				},
				{
					a: t('The k-th object in sorted order, or the rank of one', 'Đối tượng thứ k theo thứ tự từ điển, hoặc thứ hạng của một đối tượng'),
					to: { topics: ['combinatorics/lexicographic-enumeration'] },
				},
				{
					a: t('Brackets, mountain paths, derangements', 'Dãy ngoặc, đường núi, hoán vị không điểm cố định'),
					to: { topics: ['combinatorics/special-counting-sequences'] },
				},
			],
		},
	},

	// ------------------------------------------------------------------ strings
	strings: {
		area: 'strings',
		title: t('One pattern, many patterns, or every substring?', 'Một mẫu, nhiều mẫu, hay mọi xâu con?'),
		root: {
			q: t('How many patterns, and what do you ask?', 'Có bao nhiêu mẫu, và bạn hỏi gì?'),
			answers: [
				{
					a: t('No pattern: read, count, compare or cut strings', 'Không có mẫu: đọc, đếm, so sánh hoặc cắt xâu'),
					to: { topics: ['strings/string-basics'] },
				},
				{
					a: t('One pattern against one text', 'Một mẫu so với một văn bản'),
					to: {
						q: t('What do you need?', 'Bạn cần gì?'),
						answers: [
							{ a: t('Every occurrence, borders, periods', 'Mọi lần xuất hiện, biên, chu kỳ'), to: { topics: ['strings/kmp', 'strings/z-function'] } },
							{ a: t('Compare many pairs of substrings', 'So sánh rất nhiều cặp xâu con'), to: { topics: ['strings/hashing'] } },
						],
					},
				},
				{
					a: t('A dictionary of many patterns', 'Một từ điển gồm nhiều mẫu'),
					to: {
						q: t('What do you do with the dictionary?', 'Bạn làm gì với từ điển đó?'),
						answers: [
							{ a: t('Look up words and shared prefixes', 'Tra từ và tiền tố chung'), to: { topics: ['strings/trie'] } },
							{ a: t('Find every word inside one long text', 'Tìm mọi từ bên trong một văn bản dài'), to: { topics: ['strings/aho-corasick'] } },
							{ a: t('Patterns with *, | and ranges', 'Mẫu có *, | và khoảng ký tự'), to: { topics: ['strings/regex-finite-automata'] } },
						],
					},
				},
				{
					a: t('Palindromes', 'Xâu đối xứng (palindrome)'),
					to: {
						q: t('Which palindromes?', 'Những palindrome nào?'),
						answers: [
							{ a: t('The longest one, or one per center', 'Dài nhất, hoặc theo từng tâm'), to: { topics: ['strings/palindromes'] } },
							{ a: t('Every distinct palindrome', 'Mọi palindrome phân biệt'), to: { topics: ['strings/eertree'] } },
						],
					},
				},
				{
					a: t('Every substring at once: distinct substrings, longest repeat', 'Mọi xâu con cùng lúc: số xâu con phân biệt, đoạn lặp dài nhất'),
					to: { topics: ['strings/suffix-array-lcp', 'strings/suffix-automaton', 'strings/suffix-tree'] },
				},
				{
					a: t('Search a huge text with little memory', 'Tìm kiếm trong văn bản rất lớn với ít bộ nhớ'),
					to: { topics: ['strings/bwt-fm-index'] },
				},
			],
		},
	},

	// ------------------------------------------------------------------ geometry
	geometry: {
		area: 'geometry',
		title: t('Which geometry primitive?', 'Cần công cụ hình học nào?'),
		lead: t('Everything rests on the orientation test. Stay in integers whenever you can.', 'Mọi thứ dựa trên phép thử hướng. Giữ số nguyên bất cứ khi nào có thể.'),
		root: {
			q: t('What is the question about?', 'Câu hỏi xoay quanh điều gì?'),
			answers: [
				{
					a: t('A few points, lines or segments', 'Vài điểm, đường thẳng hoặc đoạn thẳng'),
					to: {
						q: t('Which test?', 'Phép thử nào?'),
						answers: [
							{ a: t('Left or right of a line? Which way does it turn?', 'Bên trái hay phải đường thẳng? Rẽ hướng nào?'), to: { topics: ['geometry/vector-orientation'] } },
							{ a: t('Do two segments meet?', 'Hai đoạn thẳng có cắt nhau?'), to: { topics: ['geometry/segment-intersection'] } },
							{ a: t('Polygon area, or a point inside a polygon', 'Diện tích đa giác, hoặc điểm có nằm trong đa giác'), to: { topics: ['geometry/polygon-area-point-location'] } },
						],
					},
				},
				{
					a: t('A convex shape', 'Một hình lồi'),
					to: {
						q: t('Which convex shape?', 'Hình lồi nào?'),
						answers: [
							{ a: t('The smallest convex polygon around points', 'Đa giác lồi nhỏ nhất bao các điểm'), to: { topics: ['geometry/convex-hull'] } },
							{ a: t('The same polygon while points are added or removed', 'Đa giác đó khi các điểm được thêm hoặc xóa'), to: { topics: ['geometry/dynamic-convex-hull'] } },
							{ a: t('The sum of two convex polygons', 'Tổng của hai đa giác lồi'), to: { topics: ['geometry/minkowski-sum'] } },
							{ a: t('The region allowed by many half-planes', 'Miền thỏa mãn nhiều nửa mặt phẳng'), to: { topics: ['geometry/half-plane-intersection'] } },
							{ a: t('The smallest circle around points', 'Đường tròn nhỏ nhất bao các điểm'), to: { topics: ['geometry/minimum-enclosing-circle'] } },
						],
					},
				},
				{
					a: t('Many objects at once', 'Rất nhiều đối tượng cùng lúc'),
					to: {
						q: t('What do you ask about them?', 'Bạn hỏi gì về chúng?'),
						answers: [
							{ a: t('The closest two points', 'Hai điểm gần nhau nhất'), to: { topics: ['geometry/nearest-pair'] } },
							{ a: t('The nearest point to each query, or online sums over boxes', 'Điểm gần nhất với mỗi truy vấn, hoặc tổng online trên các hộp'), to: { topics: ['data-structures/k-d-tree'] } },
							{ a: t('Intersections or a union, swept along x', 'Giao điểm hoặc hợp, quét dọc theo x'), to: { topics: ['geometry/sweep-line'] } },
							{ a: t('Which region of a map holds each point', 'Mỗi điểm nằm trong vùng nào của bản đồ'), to: { topics: ['geometry/planar-point-location'] } },
							{ a: t('Count triangles, lines or collinear points', 'Đếm tam giác, đường thẳng hoặc điểm thẳng hàng'), to: { topics: ['geometry/counting-geometry'] } },
							{ a: t('A third point for every pair: area, distance to the line', 'Điểm thứ ba cho mọi cặp: diện tích, khoảng cách tới đường thẳng'), to: { topics: ['geometry/direction-sweep-duality'] } },
							{ a: t('The nearest site to every location', 'Điểm gốc gần nhất với mọi vị trí'), to: { topics: ['geometry/triangulation-voronoi'] } },
							{ a: t('The hull of points in space (x, y, z)', 'Bao lồi của các điểm trong không gian (x, y, z)'), to: { topics: ['geometry/convex-hull-3d'] } },
						],
					},
				},
				{
					a: t('Grid distance |dx| + |dy|', 'Khoảng cách lưới |dx| + |dy|'),
					to: { topics: ['geometry/manhattan-distance'] },
				},
			],
		},
	},

	// ------------------------------------------------------------------ advanced
	advanced: {
		area: 'advanced',
		title: t('What makes this problem unusual?', 'Bài này lạ ở chỗ nào?'),
		lead: t(
			'Name the one thing that is unusual first: the format, the size, or what the judge accepts. Then follow it to a page.',
			'Trước hết gọi tên điều bất thường duy nhất: hình thức bài, kích thước, hay thứ trang chấm chấp nhận. Rồi đi theo nó tới một trang.',
		),
		root: {
			q: t('What is unusual about it?', 'Điều bất thường là gì?'),
			answers: [
				{
					a: t('The judge answers your queries while you run', 'Trang chấm trả lời từng truy vấn khi bạn đang chạy'),
					to: { topics: ['advanced/interactive-problems'], note: t('Print, flush, read; count the queries.', 'In, flush, đọc; đếm số truy vấn.') },
				},
				{
					a: t('Two programs, and a message passed between them', 'Hai chương trình, và một thông điệp truyền giữa chúng'),
					to: { topics: ['advanced/communication-tasks'] },
				},
				{
					a: t('"Print any valid answer, or say it is impossible"', '"In ra một đáp án hợp lệ bất kỳ, hoặc báo không tồn tại"'),
					to: { topics: ['advanced/constructive'] },
				},
				{
					a: t('Each decision is final before the rest of the input arrives', 'Mỗi quyết định là chốt luôn, trước khi phần còn lại của đầu vào tới'),
					to: { topics: ['advanced/online-algorithms'] },
				},
				{
					a: t('The exact search looks exponential', 'Tìm kiếm chính xác trông như hàm mũ'),
					to: {
						q: t('Which quantity is small?', 'Đại lượng nào nhỏ?'),
						hint: t('Read the limits, not the story.', 'Đọc giới hạn, không phải cốt truyện.'),
						answers: [
							{
								a: t('n itself, about 30 to 45, and the choices are subsets', 'Chính n, khoảng 30 tới 45, và lựa chọn là các tập con'),
								to: { topics: ['advanced/meet-in-the-middle'] },
							},
							{
								a: t('A side parameter k (answer size, terminals) is tiny', 'Một tham số phụ k (cỡ đáp án, số đỉnh đặc biệt) rất nhỏ'),
								to: { topics: ['advanced/parameterized-algorithms'] },
							},
							{
								a: t('A numeric budget or total is moderate', 'Một ngân sách hay tổng số có giá trị vừa phải'),
								to: { topics: ['advanced/complexity-and-hardness'], note: t('Pseudo-polynomial DP over the budget.', 'DP giả đa thức theo ngân sách.') },
							},
							{
								a: t('Nothing is small', 'Không có gì nhỏ'),
								to: {
									q: t('What does the judge accept?', 'Trang chấm chấp nhận gì?'),
									answers: [
										{
											a: t('Any answer within a factor of the optimum', 'Mọi đáp án không quá một hệ số so với tối ưu'),
											to: { topics: ['advanced/approximation-and-relaxation', 'advanced/metric-tsp-k-center'] },
										},
										{
											a: t('Any valid output, scored by its quality', 'Mọi đầu ra hợp lệ, chấm điểm theo chất lượng'),
											to: { topics: ['advanced/heuristic-optimization'] },
										},
										{
											a: t('Only the exact optimum', 'Chỉ đáp án tối ưu chính xác'),
											to: {
												topics: ['advanced/np-hardness-reductions'],
												note: t('Look for a promise or a special structure you missed.', 'Tìm một điều kiện đề bảo đảm hoặc cấu trúc đặc biệt bạn bỏ sót.'),
											},
										},
									],
								},
							},
						],
					},
				},
				{
					a: t('A random choice would make it easy', 'Một lựa chọn ngẫu nhiên sẽ làm bài dễ đi'),
					to: {
						q: t('Can one candidate be checked exactly and cheaply?', 'Có kiểm tra chính xác một ứng viên với chi phí rẻ được không?'),
						answers: [
							{
								a: t('Yes: sample, verify, retry', 'Có: lấy mẫu, kiểm tra, thử lại'),
								to: { topics: ['advanced/randomized-algorithms'], note: t('Las Vegas: always right, random time.', 'Las Vegas: luôn đúng, thời gian ngẫu nhiên.') },
							},
							{
								a: t('No: bound the chance of a wrong answer', 'Không: chặn xác suất trả lời sai'),
								to: { topics: ['advanced/randomized-algorithms', 'advanced/probabilistic-analysis-tail-bounds'] },
							},
						],
					},
				},
				{
					a: t('Optimize over real numbers: a point, a blend, a fraction', 'Tối ưu trên số thực: một điểm, một tỉ lệ pha trộn, một phân số'),
					to: {
						q: t('What shape is the objective?', 'Hàm mục tiêu có dạng gì?'),
						answers: [
							{
								a: t('Linear, with linear constraints', 'Tuyến tính, ràng buộc cũng tuyến tính'),
								to: { topics: ['advanced/simplex', 'advanced/optimization-and-duality'] },
							},
							{
								a: t('Convex, with no closed form', 'Lồi, không có công thức đóng'),
								to: { topics: ['advanced/gradient-descent'] },
							},
						],
					},
				},
				{
					a: t('The right algorithm, but too slow by a constant, or a stubborn WA', 'Đúng thuật toán, nhưng chậm một hằng số, hoặc WA mãi không tìm ra'),
					to: { topics: ['advanced/algorithm-engineering'] },
				},
			],
		},
	},

	// ------------------------------------------------------------------ topic choosers (placed on one topic page each)
	// dp/knapsack-family, Variant Chooser
	knapsack: {
		area: 'dp',
		title: t('Which knapsack is it?', 'Đây là bài cái túi nào?'),
		lead: t(
			'First check that the capacity fits in an array, then ask how often each item may be used.',
			'Trước hết kiểm tra sức chứa có vừa một mảng không, rồi hỏi mỗi món được dùng bao nhiêu lần.',
		),
		root: {
			q: t('Does the capacity fit in an array (n·W up to about 10⁸)?', 'Sức chứa có vừa một mảng không (n·W khoảng 10⁸ trở xuống)?'),
			answers: [
				{
					a: t('Yes', 'Có'),
					to: {
						q: t('How often may each item be used?', 'Mỗi món được dùng bao nhiêu lần?'),
						answers: [
							{ a: t('At most once', 'Nhiều nhất một lần'), to: { topics: ['dp/knapsack-family'], note: t('0/1: the capacity loop goes down.', '0/1: vòng lặp sức chứa đi xuống.') } },
							{ a: t('Any number of times', 'Bao nhiêu lần cũng được'), to: { topics: ['dp/knapsack-family'], note: t('Unbounded: the loop goes up.', 'Không giới hạn: vòng lặp đi lên.') } },
							{
								a: t('At most cᵢ copies of item i', 'Món i có nhiều nhất cᵢ bản'),
								to: { topics: ['dp/knapsack-family'], note: t('Bounded: split into 1, 2, 4, … copies, then 0/1.', 'Bị chặn: tách thành 1, 2, 4, … bản, rồi làm 0/1.') },
							},
							{
								a: t('At most one item from each group', 'Mỗi nhóm lấy nhiều nhất một món'),
								to: { topics: ['dp/knapsack-family'], note: t('Grouped: read from a copy of the row.', 'Theo nhóm: đọc từ bản sao của hàng.') },
							},
							{
								a: t('Items on a tree: a child only with its parent', 'Các món trên cây: lấy con chỉ khi lấy cha'),
								to: { topics: ['dp/tree-dp'], note: t('Merge the children like knapsacks.', 'Gộp các con như những cái túi.') },
							},
						],
					},
				},
				{
					a: t('No, W is huge', 'Không, W rất lớn'),
					to: {
						q: t('Are the values small?', 'Các giá trị có nhỏ không?'),
						answers: [
							{
								a: t('Yes: the sum of values fits in an array', 'Có: tổng các giá trị vừa một mảng'),
								to: { topics: ['dp/knapsack-family'], note: t('Value-indexed: the least weight for each value.', 'Theo giá trị: khối lượng nhỏ nhất cho từng giá trị.') },
							},
							{
								a: t('No, but n is at most about 40', 'Không, nhưng n chỉ khoảng 40 trở xuống'),
								to: { topics: ['advanced/meet-in-the-middle'], note: t('Two halves of 2^(n/2) subsets each.', 'Hai nửa, mỗi nửa 2^(n/2) tập con.') },
							},
						],
					},
				},
			],
		},
	},

	// data-structures/mos-algorithm, Variant Chooser
	'range-queries': {
		area: 'data-structures',
		title: t('Which range-query tool?', 'Truy vấn đoạn: dùng công cụ nào?'),
		lead: t(
			'Ask first how the array changes; the lightest tool that answers the question wins.',
			'Trước hết hỏi mảng thay đổi thế nào; công cụ nhẹ nhất mà trả lời được câu hỏi là công cụ nên dùng.',
		),
		root: {
			q: t('How does the array change between the queries?', 'Giữa các truy vấn, mảng thay đổi thế nào?'),
			answers: [
				{
					a: t('Never', 'Không bao giờ'),
					to: {
						q: t('What do you ask about [l, r]?', 'Bạn hỏi gì về [l, r]?'),
						answers: [
							{ a: t('A sum or a count', 'Tổng hoặc số lượng'), to: { topics: ['foundations/patterns/prefix-sums'], note: t('pref[r] − pref[l−1], O(1) a query', 'pref[r] − pref[l−1], O(1) mỗi truy vấn') } },
							{ a: t('min, max or gcd', 'min, max hoặc gcd'), to: { topics: ['data-structures/sparse-table'], note: t('O(1) a query after O(n log n)', 'O(1) mỗi truy vấn sau O(n log n)') } },
							{
								a: t('Distinct values or counts, all queries known first', 'Số giá trị phân biệt hoặc số lần xuất hiện, biết trước mọi truy vấn'),
								to: { topics: ['data-structures/mos-algorithm', 'data-structures/offline-tricks'] },
							},
							{
								a: t('The k-th smallest value, answered online', 'Giá trị nhỏ thứ k, trả lời online'),
								to: { topics: ['data-structures/wavelet-tree', 'data-structures/persistent-data-structures'] },
							},
						],
					},
				},
				{
					a: t('Point updates', 'Cập nhật từng điểm'),
					to: {
						q: t('Can the answer be undone by subtraction?', 'Đáp án có "trừ ngược" được không?'),
						answers: [
							{ a: t('Yes: sums, counts, xor', 'Có: tổng, số lượng, xor'), to: { topics: ['data-structures/fenwick-tree'] } },
							{ a: t('No: min, max, or a custom merge', 'Không: min, max hoặc phép gộp tự định nghĩa'), to: { topics: ['data-structures/segment-tree'] } },
						],
					},
				},
				{
					a: t('Range updates', 'Cập nhật trên đoạn'),
					to: {
						q: t('When do you read the array?', 'Khi nào bạn đọc mảng?'),
						answers: [
							{ a: t('Once, after all the updates', 'Một lần, sau mọi cập nhật'), to: { topics: ['foundations/patterns/difference-arrays'] } },
							{
								a: t('Range adds, then single values', 'Cộng trên đoạn, rồi đọc từng phần tử'),
								to: { topics: ['data-structures/fenwick-tree'], note: t('On the difference array.', 'Trên mảng hiệu.') },
							},
							{
								a: t('Range add or assign, then range sums or minima', 'Cộng hoặc gán trên đoạn, rồi hỏi tổng hoặc min trên đoạn'),
								to: { topics: ['data-structures/lazy-segment-tree'] },
							},
							{
								a: t('Range chmin ("cap at x"), then range sums', 'Gán min trên đoạn ("chặn trên bởi x"), rồi hỏi tổng'),
								to: { topics: ['data-structures/segment-tree-beats'] },
							},
							{
								a: t('An operation no tree node can summarize', 'Một phép mà không nút cây nào tóm tắt được'),
								to: { topics: ['data-structures/sqrt-decomposition'] },
							},
						],
					},
				},
			],
		},
	},

	// combinatorics/counting-basics, Variant Chooser
	counting: {
		area: 'combinatorics',
		title: t('Counting: four questions', 'Bài đếm: bốn câu hỏi'),
		lead: t(
			'Identical items? Order? Repetition? Extra rules? Answer them in this order and the formula falls out.',
			'Các phần tử giống nhau? Thứ tự? Lặp lại? Ràng buộc thêm? Trả lời theo đúng thứ tự này là ra công thức.',
		),
		root: {
			q: t('Are the items identical (only how many go where matters)?', 'Các phần tử có giống hệt nhau không (chỉ quan trọng bao nhiêu cái vào đâu)?'),
			answers: [
				{
					a: t('No, they are distinct', 'Không, chúng khác nhau'),
					to: {
						q: t('Does the order of the chosen items matter?', 'Thứ tự các phần tử được chọn có quan trọng không?'),
						answers: [
							{
								a: t('Yes', 'Có'),
								to: {
									q: t('May an item repeat?', 'Một phần tử có được lặp lại không?'),
									answers: [
										{ a: t('Yes, freely', 'Có, tùy ý'), to: { topics: ['combinatorics/counting-basics'], note: t('nᵏ', 'nᵏ') } },
										{ a: t('No', 'Không'), to: { topics: ['combinatorics/counting-basics'], note: t('P(n, k) = n! / (n − k)!', 'P(n, k) = n! / (n − k)!') } },
										{
											a: t('Each kind a fixed number of times', 'Mỗi loại đúng một số lần cho trước'),
											to: { topics: ['combinatorics/counting-basics'], note: t('Multinomial: n! / (c₁! c₂! …)', 'Hệ số đa thức: n! / (c₁! c₂! …)') },
										},
									],
								},
							},
							{
								a: t('No', 'Không'),
								to: {
									q: t('May an item repeat?', 'Một phần tử có được lặp lại không?'),
									answers: [
										{ a: t('Yes', 'Có'), to: { topics: ['combinatorics/counting-basics'], note: t('Multisets: C(n + k − 1, k)', 'Đa tập: C(n + k − 1, k)') } },
										{ a: t('No', 'Không'), to: { topics: ['combinatorics/counting-basics'], note: t('C(n, k)', 'C(n, k)') } },
									],
								},
							},
						],
					},
				},
				{
					a: t('Yes: identical items into boxes', 'Có: các phần tử giống nhau chia vào các hộp'),
					to: {
						q: t('Which rule holds for each box?', 'Mỗi hộp phải thỏa điều kiện gì?'),
						answers: [
							{
								a: t('None, a box may stay empty', 'Không có, hộp được để trống'),
								to: { topics: ['combinatorics/counting-basics'], note: t('Stars and bars: C(m + n − 1, n − 1)', 'Chia kẹo Euler: C(m + n − 1, n − 1)') },
							},
							{
								a: t('At least Lᵢ in box i', 'Hộp i có ít nhất Lᵢ'),
								to: { topics: ['combinatorics/counting-basics'], note: t('Give Lᵢ first, then stars and bars.', 'Chia trước Lᵢ, rồi chia kẹo Euler.') },
							},
							{ a: t('At most Uᵢ in box i', 'Hộp i có nhiều nhất Uᵢ'), to: { topics: ['combinatorics/bounded-compositions'] } },
							{
								a: t('The boxes are identical too', 'Các hộp cũng giống nhau'),
								to: { topics: ['combinatorics/special-counting-sequences'], note: t('Partitions and Stirling numbers.', 'Phân hoạch và số Stirling.') },
							},
						],
					},
				},
				{
					a: t('Some objects are forbidden', 'Có những đối tượng bị cấm'),
					to: {
						q: t('How do the bad objects look?', 'Các đối tượng xấu trông thế nào?'),
						answers: [
							{ a: t('One simple bad family', 'Một họ xấu đơn giản'), to: { topics: ['combinatorics/counting-basics'], note: t('Count all, subtract the bad.', 'Đếm tất cả, trừ đi phần xấu.') } },
							{ a: t('Several bad events that overlap', 'Nhiều sự kiện xấu chồng lên nhau'), to: { topics: ['combinatorics/inclusion-exclusion'] } },
						],
					},
				},
			],
		},
	},
};
