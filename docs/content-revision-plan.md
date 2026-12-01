# Content Revision Plan

- Purpose: one executable checklist for closing the remaining content gaps, so the repo covers a full advanced-undergrad algorithms course end to end instead of only the contest core
- Scope: new topic pages, deepening of existing pages, templates, solved notes, and the verification needed before any of it counts as shipped
- Doc type: planning
- Owner: repo maintainer
- Status: active
- Last reviewed: 2026-12-01
- Primary audit source: [UIUC CS 473 Algorithms, Fall 2026](https://courses.grainger.illinois.edu/cs473/fa2026/) (Timothy Chan), cross-checked against the existing topic tree
- Canonical companion docs: [Algorithm Gap Roadmap](algorithm-gap-roadmap.md), [Book Coverage Roadmap](book-coverage-roadmap.md), [Topic Template](topic-template.md), [Source Map](source-map.md)

This is **not** a course track. The course is only used as an audit lens: every lecture topic should map to a normal repo page under `topics/`, written to the [Topic Template](topic-template.md) contract like every other page.

## How The Audit Was Done

1. Took every lecture topic and every named algorithm from the CS 473 Fall 2026 schedule.
2. Searched `topics/`, `templates/`, and `notebook/` for the algorithm, its common aliases, and its key theorem names.
3. Classified each item:
   - `covered`: a page teaches it with a proof sketch, a template or solution, and practice
   - `partial`: it is mentioned or used inside another page, but never taught directly
   - `missing`: zero or near-zero hits

## Coverage Matrix

| Lecture block | Algorithms / ideas | Status | Where it lives now | Action |
| --- | --- | --- | --- | --- |
| Divide and conquer | closest pair (Shamos) | covered | [Nearest Pair](../topics/geometry/nearest-pair/README.md) | small: add the recurrence `T(n)=2T(n/2)+O(n)` derivation and a link to the new recurrences page |
| Divide and conquer | recurrences, master theorem, recursion-tree method | missing | none | **new page** `foundations/recurrences-master-theorem` (W1) |
| Polynomial multiplication | convolution, FFT | covered | [FFT / NTT](../topics/math/fft-ntt/README.md) | none for the core |
| FFT applications | string matching with wildcards (don't cares), Hamming/fuzzy matching | missing | none | **new section** in FFT page plus a solved note (W1) |
| Multiplication | Karatsuba | missing | none | **new page** `math/karatsuba-and-fast-multiplication` (W1) |
| Matrix multiplication | Strassen, fast matrix multiplication exponent, Freivalds verification, boolean matrix product via bitsets | missing | only matrix power inside [Linear Recurrence](../topics/math/linear-recurrence/README.md) | **new page** `math/matrix-multiplication` (W1) |
| DP | line breaking / text justification (sum of cubed slack) | missing | none | **new worked example** in [DP Foundations](../topics/dp/foundations/README.md), or its own leaf if it grows (W2) |
| DP | LCS, edit distance | partial | one mention in DP Foundations | **new page** `dp/sequence-alignment-lcs-edit-distance` (W2) |
| DP | LCS in linear space (Hirschberg; Chowdhury-Ramachandran), four-Russians subquadratic LCS, bit-parallel LCS | missing | none | sections in the same new page; bit-parallel LCS cross-links [Bit Parallelism](../topics/dp/bit-parallelism/README.md) (W2) |
| DP speedups | Monge arrays, totally monotone matrices, SMAWK, F. Yao's quadrangle-inequality speedup, max-perimeter convex subpolygon | partial | Monge only named in [Divide And Conquer DP](../topics/dp/divide-and-conquer-dp/README.md) and [Knuth Optimization](../topics/dp/knuth-optimization/README.md) | **new page** `dp/monge-smawk` as the theory parent of D&C DP and Knuth (W2) |
| DP | optimal binary search tree | partial | Knuth page mentions Knuth-Yao but never solves OBST | **new worked example + template** in Knuth Optimization (W2) |
| DP | subset sum: pseudo-polynomial DP, bitset DP, convolution / FFT route | partial | [Knapsack Family](../topics/dp/knapsack-family/README.md), [Bit Parallelism](../topics/dp/bit-parallelism/README.md), [Meet In The Middle](../topics/advanced/meet-in-the-middle/README.md) | add one comparison section "three ways to do subset sum" to Knapsack Family (W2) |
| Randomized | Miller-Rabin primality (randomized and deterministic 64-bit), Fermat test and Carmichael numbers, AKS as a pointer | partial | a subsection of [Pollard-Rho](../topics/math/pollard-rho/README.md) | **new page** `math/primality-testing` (W3) |
| Randomized | linearity of expectation, Markov / Chebyshev / Chernoff tail bounds, randomized quicksort analysis, hiring problem | missing | the [Randomized Algorithms](../topics/advanced/randomized-algorithms/README.md) hub has the vocabulary, but no tail bounds | **new page** `advanced/probabilistic-analysis-tail-bounds` (W3) |
| String matching | Rabin-Karp | covered | [String Hashing](../topics/strings/hashing/README.md) | small: add the false-positive probability argument (prime modulus, random base) (W3) |
| Hashing | universal hashing, 2-universal families, chaining analysis, perfect hashing (FKS), cuckoo hashing, linear probing, anti-hash tests vs `unordered_map` | missing | none | **new page** `data-structures/hash-tables-universal-perfect` (W3) |
| Randomized geometry | minimum enclosing circle (Welzl), Seidel's randomized incremental LP, backward analysis | missing | none | **new page** `geometry/minimum-enclosing-circle` (W3) |
| Selection | quickselect, median of medians, Floyd-Rivest / random sampling | partial | `nth_element` pointer in [Sorting](../topics/foundations/patterns/sorting/README.md) | **new page** `foundations/selection-median-finding` (W3) |
| Bipartite matching | augmenting paths, Hungarian method, Hopcroft-Karp | covered | [Matching](../topics/graphs/matching/README.md), [Hungarian](../topics/graphs/hungarian-assignment/README.md) | small: add the `O(sqrt(V) E)` phase-count proof sketch for Hopcroft-Karp, plus König's theorem and Hall's theorem (W4) |
| Max flow | Ford-Fulkerson, max-flow min-cut, integrality, Edmonds-Karp | covered | [Flow](../topics/graphs/flow/README.md) | small: add the Edmonds-Karp `O(VE)` augmentation bound proof, and a note on recent near-linear max flow (Chen et al. 2022) as reading only (W4) |
| Linear programming | simplex | covered | [Simplex](../topics/advanced/simplex/README.md) | small: degeneracy, Bland's rule, the geometry of vertices (W4) |
| Linear programming | duality, complementary slackness | covered | [Optimization And Duality](../topics/advanced/optimization-and-duality/README.md) | small: max-flow / min-cut and König derived as LP duals (W4) |
| NP-hardness | P, NP, Cook-Levin, the classic reduction chain (SAT, 3SAT, independent set, clique, vertex cover, Hamiltonian cycle, TSP, 3-coloring, subset sum, partition), fine-grained hardness (SETH, 3SUM, OV) | partial | [Complexity And Hardness](../topics/advanced/complexity-and-hardness/README.md) is contest-oriented (pseudo-polynomial vs strong hardness) and has no reductions | **new page** `advanced/np-hardness-reductions` (W4) |
| Approximation | vertex cover 2-approx, set cover greedy, LP rounding, FPTAS | covered | [Approximation And Relaxation](../topics/advanced/approximation-and-relaxation/README.md) | none for these |
| Approximation | metric TSP: MST doubling 2-approx, Christofides 1.5-approx, inapproximability of general TSP; k-center 2-approx | missing | none | **new page** `advanced/metric-tsp-k-center` (W4) |

Totals: 8 covered, 7 partial, 10 missing. That means **12 new pages** and **11 deepening edits** (W1 to W4).

## Beyond The Course: Other Canon Still Missing

These are not in this CS 473 offering, but the same audit found them missing. Add them after the course-driven work, in this order:

| Priority | Topic | Proposed home | Why |
| --- | --- | --- | --- |
| high | Bloom filter, Count-Min sketch, reservoir sampling, HyperLogLog | `advanced/streaming-sketches` | standard randomized-algorithms canon; zero hits today |
| high | Schwartz-Zippel and polynomial identity testing (also: randomized perfect matching via Tutte matrix) | section in `advanced/probabilistic-analysis-tail-bounds`, or its own leaf | shows up in contests as "hash the polynomial" tricks |
| high | dominator tree (Lengauer-Tarjan) | `graphs/dominator-tree` | real contest topic, zero hits |
| medium | minimum mean cycle (Karp), Johnson's reweighting | sections in [Shortest Paths](../topics/graphs/shortest-paths/README.md) | Johnson has 1 hit, Karp mean cycle has 0 |
| medium | color coding, treewidth DP | `advanced/parameterized-algorithms` | completes the FPT story in Complexity And Hardness |
| medium | amortized analysis as its own page (potential method, accounting method, dynamic arrays, splay amortization) | `foundations/amortized-analysis` | currently scattered across 13 pages |
| low | Fibonacci heap, van Emde Boas | reading-only sections in [Heaps](../topics/data-structures/heaps-and-ordered-sets/README.md) and [X-fast / Y-fast Tries](../topics/data-structures/x-fast-y-fast-tries/README.md) | textbook completeness; low contest value |
| low-med | multiplicative weights / experts (Hedge) | `advanced/multiplicative-weights` | appears in CMU 15-451, CMU 15-750, Stanford CS261, and CLRS 4e |

## Cross-Source Audit (2026-12-01)

After the CS 473 pass, the repo was audited again against four independent families of sources. Every row below had **0 hits, or only passing mentions**, in `topics/`, `templates/`, and `notebook/` under case-insensitive grep with several aliases. Every row with 0 to 2 hits was confirmed by opening the page. Items already listed above are excluded.

Source key (the `Src` column):

- `T` textbooks: CLRS 4e, Kleinberg-Tardos, Erickson (book plus extra notes), Dasgupta-Papadimitriou-Vazirani, Sedgewick-Wayne, Skiena 3e, Motwani-Raghavan, Mitzenmacher-Upfal, Williamson-Shmoys
- `R` CP references: cp-algorithms, USACO Guide (all divisions), CSES problem set and handbook, KACTL, AtCoder Library, Library Checker
- `S` syllabi: IOI Syllabus 2025, MIT 6.046 / 6.854 / 6.851, Stanford CS161 / CS166 / CS261, CMU 15-451 / 15-750, Berkeley CS170, Princeton COS 423 / COS 521
- `M` modern CP: OI-wiki full navigation, Library Checker categories, techniques that became standard roughly 2018-2026

The more letters a row has, the more independent sources expect the topic. Priority combines that agreement with contest relevance. `W6` to `W8` refer to the waves below.

Biggest surprise: several **core** contest topics have no page at all, including LIS, Catalan / Stirling, ternary search, sqrt decomposition, difference constraints, and max-closure. These go first, ahead of the remaining CS 473 theory items.

### Foundations And Patterns

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Ternary search on unimodal functions, golden-section search, integer vs real version | R M | high | `foundations/patterns/ternary-search` | W6 |
| Interactive problems: query budgets, adaptive judges, flushing, interactive binary search | R M | high | `advanced/interactive-problems` | W6 |
| Sorting algorithms themselves: merge sort plus inversion counting, heapsort, quicksort partition schemes (Lomuto / Hoare / 3-way), counting / radix / bucket sort, `Ω(n log n)` comparison lower bound, adversary arguments | T S | med | `foundations/sorting-algorithms-lower-bounds` | W7 |
| Arbitrary-precision integers (add, subtract, multiply, short division), with Karatsuba on top | R S | med | `math/big-integer` plus template | W7 |
| Expression parsing (shunting-yard, recursive descent) | R | med | `foundations/expression-parsing` | W7 |
| Branch and bound | T | med | section in [Recursion / Backtracking](../topics/foundations/recursion-backtracking/README.md) | W7 |
| Gray code, combinatorial generation | T M | low | section in [Bit Tricks](../topics/foundations/bit-tricks/README.md) | W8 |

### Data Structures

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Sqrt decomposition as a general technique: blocks, rebuild every `√q`, heavy / light by degree, sqrt tree as reading | R M | high | `data-structures/sqrt-decomposition` | W6 |
| Dynamic / sparse (implicit) segment tree; segment tree merging and splitting | R M | high | `data-structures/segment-tree-dynamic-merging` | W6 |
| 2D range queries: 2D Fenwick, merge-sort tree, segment tree of segment trees, offline rectangle sum by sweep, range tree plus fractional cascading, kd-tree | T R S M | high | `data-structures/2d-range-queries` | W6 |
| CDQ divide and conquer (offline 3D dominance, D&C on time, online convolution as a follow-up) | R S M | high | `data-structures/cdq-divide-and-conquer` | W6 |
| Segment-tree node patterns: max-subarray (Kadane) merge, count of minimums | R | med | section in [Segment Tree](../topics/data-structures/segment-tree/README.md) | W7 |
| Cartesian tree, LCA-RMQ reduction, Fischer-Heun `<O(n), O(1)>` RMQ | S M | med-high | `data-structures/cartesian-tree-rmq` | W7 |
| Sliding-window aggregation (two-stack queue, SWAG); monotone-queue DP optimization | R M | med | sections in [Monotonic Stack / Queue](../topics/data-structures/monotonic-stack-queue/README.md) | W7 |
| Weighted / potential DSU with a template | M | med | section in [DSU](../topics/data-structures/dsu/README.md) | W7 |
| Succinct rank / select bitvectors, wavelet matrix | S | med | section in [Wavelet Tree](../topics/data-structures/wavelet-tree/README.md) | W7 |
| Kinetic segment tree (kinetic tournament) | S M | low-med | section in [Segment Tree Beats](../topics/data-structures/segment-tree-beats/README.md) | W8 |
| Online fully dynamic connectivity (Holm-de Lichtenberg-Thorup) | S | low | reading section in [DSU Rollback](../topics/data-structures/dsu-rollback/README.md) | W8 |
| Binomial heap, retroactive structures, order maintenance, Tango trees, fusion trees | S | theory | reading notes in the matching existing pages | W8 |

### Graphs

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Difference constraints via shortest paths and potentials | T M | high | section in [Shortest Paths](../topics/graphs/shortest-paths/README.md) | W6 |
| Min-cut modeling: project selection / max-weight closure, image segmentation, baseball elimination | T S | high | `graphs/min-cut-modeling` | W6 |
| Minimum path cover in a DAG, Dilworth, Mirsky, Erdős-Szekeres | T R S M | high | `graphs/path-cover-dilworth` (next to the planned König / Hall work) | W6 |
| Functional / successor graphs: k-th successor, Floyd cycle finding, cycle plus tail | R | high | `graphs/functional-graphs` | W6 |
| Directed MST / minimum arborescence (Chu-Liu / Edmonds; Tarjan `O(E log V)` as follow-up) | T R S M | med-high | `graphs/directed-mst` | W7 |
| Second-best MST, MST edge checks via max edge on the path | T R | med-high | section in [MST](../topics/graphs/mst/README.md) | W7 |
| Matrix-tree theorem (Kirchhoff, directed version), BEST theorem, LGV lemma | R M | med-high | `math/matrix-tree-lgv` | W7 |
| Prüfer code, Cayley's formula | R M | med | section in [Trees](../topics/graphs/trees/README.md) | W7 |
| Steiner tree: Dreyfus-Wagner subset DP plus Dijkstra; MST 2-approximation | T M | med | `dp/steiner-tree-dp` | W7 |
| Exact exponential algorithms: chromatic number by inclusion-exclusion, max clique / MIS (Bron-Kerbosch, branching) | T R M | med | `advanced/exact-exponential-algorithms` (sibling of the planned `parameterized-algorithms`) | W7 |
| Triangle counting (degree orientation `O(m√m)`, bitset variant) | S | med | `graphs/triangle-counting` | W7 |
| Dynamic DP (DP on HLD, `(max, +)` matrices on paths) | M | med | `dp/dynamic-dp` | W7 |
| Strong orientation (Robbins); explicit block-cut tree construction | R M | med | sections in [Bridges / Articulation](../topics/graphs/bridges-articulation/README.md) | W7 |
| Girth (shortest cycle); counting fixed-length walks | R | med | sections in [BFS / DFS](../topics/graphs/bfs-dfs/README.md) and [Linear Recurrence](../topics/math/linear-recurrence/README.md) | W7 |
| Chinese postman / route inspection | T | med | section in [Eulerian Path / Cycle](../topics/graphs/eulerian-path-cycle/README.md) | W7 |
| Link-cut tree with subtree aggregates (virtual children); top tree as reading | M | med | section in [Link-Cut Tree](../topics/graphs/link-cut-tree/README.md) | W7 |
| Manhattan MST and the 45° rotation trick | R M | med | `geometry/manhattan-distance` | W7 |
| k-shortest paths (Yen, Eppstein via persistent heaps), fracturing search | R M | low-med | `graphs/k-shortest-paths` | W8 |
| Bipartite edge coloring, Vizing as reading | T R | low | section in [Matching](../topics/graphs/matching/README.md) | W8 |
| Planar graphs: Euler's formula, `E <= 3V - 6` | R S | low-med | section in [Graph Modeling](../topics/graphs/graph-modeling/README.md) | W8 |
| Tree hashing (AHU, random-polynomial hash) | M | low-med | section in [Tree Isomorphism](../topics/graphs/tree-isomorphism/README.md) | W8 |

### Dynamic Programming And Greedy

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Longest increasing subsequence: `O(n log n)` patience / `lower_bound`, reconstruction, non-decreasing variant, BIT version | T R M | high | `dp/longest-increasing-subsequence` | W6 |
| Weighted interval scheduling (DP plus binary search), segmented least squares | T S | high | worked examples in [DP Foundations](../topics/dp/foundations/README.md) | W6 |
| Greedy scheduling with exchange arguments: earliest-deadline-first for max lateness, interval partitioning, Moore-Hodgson | T | high | `greedy/scheduling-exchange-arguments` | W6 |
| Optimal offline caching (Belady); online paging (LRU, marking), move-to-front | T S | med | greedy worked example plus a section in [Online Algorithms](../topics/advanced/online-algorithms/README.md) | W7 |
| Min-plus convolution (convex x convex, convex x arbitrary), LARSCH | R M | med | extend the planned `dp/monge-smawk` | W7 |
| Li Chao tree on segments, Li Chao merging | M | med | section in [CHT / Li Chao](../topics/dp/cht-li-chao/README.md) | W7 |
| CYK / DP over context-free grammars | T | low | section in [Interval DP](../topics/dp/interval-dp/README.md) | W8 |

### Math And Combinatorics

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Special counting sequences: Catalan, Stirling (both kinds), Bell, integer partitions (pentagonal theorem), derangements, Eulerian numbers | T R M | high | `combinatorics/special-counting-sequences` | W6 |
| Lagrange interpolation (`O(n)` for consecutive `x`), sums of k-th powers, Faulhaber / Bernoulli | T R M | high | `math/lagrange-interpolation` | W6 |
| XOR / Zobrist / random-weight hashing of sets and multisets | R M | high | section in [String Hashing](../topics/strings/hashing/README.md) | W6 |
| Arbitrary-mod convolution (3 NTTs plus Garner, or split FFT) | R | high | section in [FFT / NTT](../topics/math/fft-ntt/README.md) plus `templates/math/convolution-any-mod.cpp` | W6 |
| `floor_sum` (`sum floor((ai+b)/m)`), min of mod of linear | R M | med-high | `math/floor-sum` | W7 |
| Determinant, inverse, and rank mod `p`; GF(2) bitset Gauss; LUP | T R | med-high | sections and templates in [Gaussian Elimination](../topics/math/gaussian-elimination/README.md) | W7 |
| FPS log / exp / pow / sqrt templates, polynomial division, multipoint evaluation, fast interpolation, Taylor shift, Bostan-Mori | R M | med-high | extend [Polynomial / FPS](../topics/math/polynomial-fps/README.md), plus `math/polynomial-multipoint-shift` | W7 |
| Continued fractions, Stern-Brocot tree, best rational approximation | R M | med | `math/continued-fractions-stern-brocot` | W7 |
| Markov chains and random walks (hitting times, stationary distribution), coupon collector, balls into bins, power of two choices | T S | med | `math/markov-chains-random-walks`, plus sections in the planned tail-bounds page | W7 |
| Games: zero-sum games and the minimax theorem via LP duality; game-tree minimax, alpha-beta, retrograde analysis for cyclic games | T S | med | sections in [Game Theory](../topics/math/game-theory/README.md) and [Optimization And Duality](../topics/advanced/optimization-and-duality/README.md) | W7 |
| GCD / LCM convolution | R | low-med | section in [Dirichlet Prefix Sums](../topics/math/dirichlet-prefix-sums/README.md) | W8 |
| Montgomery / Barrett multiplication, `__int128` mulmod | R | low-med | section in [Modular Arithmetic](../topics/math/modular-arithmetic/README.md) | W8 |
| RSA (modpow, inverse, CRT speedup) | T S | low | section in [Modular Arithmetic](../topics/math/modular-arithmetic/README.md) | W8 |
| Number-theory leaves: exLucas, segmented sieve, integer k-th root, two-square sums, tetration | R M | low | sections in [Number Theory Basics](../topics/math/number-theory-basics/README.md) and [Lucas](../topics/math/lucas-theorem/README.md) | W8 |
| Polynomial composition, Lagrange inversion | M | low-med | reading section in [Polynomial / FPS](../topics/math/polynomial-fps/README.md) | W8 |
| Numerical methods: Newton's method, Simpson / adaptive integration | R | low-med | `math/numerical-methods` | W8 |

### Strings

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Lyndon factorization (Duval), minimum cyclic rotation | R M | med | `strings/lyndon-minimum-rotation` | W7 |
| Runs / tandem repeats (Main-Lorentz) | M | low-med | section in the same page | W8 |
| SA-IS linear suffix array | S M | low-med | section plus template in [Suffix Array / LCP](../topics/strings/suffix-array-lcp/README.md) | W8 |
| Burrows-Wheeler transform, FM-index; LZ77 / LZW | T S | low | `strings/bwt-fm-index`, plus a section in [Huffman](../topics/greedy/huffman-data-compression/README.md) | W8 |
| Boyer-Moore / Horspool; ternary search tries; LSD / MSD string sort | T | low | sections in [KMP](../topics/strings/kmp/README.md) and [Trie](../topics/strings/trie/README.md) | W8 |

### Geometry

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Rotating calipers: farthest pair, width, antipodal pairs | R | med-high | section plus template in [Convex Hull](../topics/geometry/convex-hull/README.md) | W7 |
| Circle primitives: circle-line, circle-circle, tangents, circumcircle, circle-polygon area | R | med | `geometry/circles` | W7 |
| Delaunay / Voronoi, polygon triangulation (ear clipping), 3D hull | T R S | low | `geometry/triangulation-voronoi` | W8 |

### Advanced And Theory

| Topic | Src | Priority | Proposed home | Wave |
| --- | --- | --- | --- | --- |
| Heuristic optimization: local search, hill climbing, simulated annealing, beam search (AtCoder Heuristic, IOI output-only) | T R S M | med | `advanced/heuristic-optimization` | W7 |
| More approximation: makespan / list scheduling / LPT, bin packing (FFD), MAX-SAT 7/8 with derandomization by conditional expectations, facility location | T S | low | sections in [Approximation And Relaxation](../topics/advanced/approximation-and-relaxation/README.md) | W8 |
| k-wise independence, tabulation hashing | S | low-med | add to the scope of the planned W3 `hash-tables-universal-perfect` | W3 |
| Cuckoo filters, XOR filters, IBLT / peeling | S | low | add to the scope of the planned `advanced/streaming-sketches` | W5 |
| k-means | T | low | section in [Machine Learning Algorithms](../topics/advanced/machine-learning-algorithms/README.md) | W8 |
| Out of scope (theory-only; at most one breadth page): distributed algorithms (Luby MIS), cache-oblivious algorithms, ellipsoid / interior point / SDP (Goemans-Williamson), Johnson-Lindenstrauss, spectral methods, Lovász local lemma | T S | theory | none for now | — |

## Waves

Each wave should end with the "definition of done" checks below. Order: cheapest and most reused first, theory-heavy last.

### W1: Divide And Conquer And Fast Multiplication

- [ ] `topics/foundations/recurrences-master-theorem/` (Theory-Led): recursion tree, master theorem with all three cases, Akra-Bazzi as a pointer, the "unbalanced split" trap
- [ ] `topics/math/karatsuba-and-fast-multiplication/` (Technique Leaf): Karatsuba proof, crossover threshold versus schoolbook, why FFT wins asymptotically; template `templates/math/karatsuba.cpp`
- [ ] `topics/math/matrix-multiplication/` (Technique Leaf): cache-friendly `i-k-j` loop order, Strassen's 7-product identity, `omega` as reading only, Freivalds verification with error analysis, boolean product with `bitset`; templates `templates/math/strassen.cpp` and `templates/math/freivalds.cpp`
- [ ] FFT page, new section "Pattern Matching With Wildcards": the `sum (a-b)^2 a b` trick (Clifford-Clifford), plus Hamming-distance counting per alphabet letter; solved note for Codeforces 528D *Fuzzy Search*
- [ ] Nearest Pair page: add the recurrence derivation and link the new recurrences page

### W2: Advanced Dynamic Programming

- [ ] `topics/dp/sequence-alignment-lcs-edit-distance/` (Technique Leaf): LCS, edit distance, reconstruction, Hirschberg linear-space reconstruction, four-Russians idea, bit-parallel LCS; solved notes for AtCoder EDPC F *LCS* and CSES 1639 *Edit Distance*; templates for LCS-with-path and Hirschberg
- [ ] `topics/dp/monge-smawk/` (Family / Chooser): Monge and quadrangle inequality definitions, total monotonicity, SMAWK `O(n)` row minima, how D&C DP, Knuth, and Yao's speedup are special cases, max-perimeter convex subpolygon as the worked example; template `templates/dp/smawk.cpp`
- [ ] Knuth Optimization page: optimal BST worked example with proof of `opt` monotonicity; solved note for UVa 10304 *Optimal Binary Search Tree*
- [ ] DP Foundations page: line-breaking worked example (state = last break, cost = cubed slack)
- [ ] Knapsack Family page: "three ways to do subset sum" (`O(nS)` DP, `bitset`, FFT / generating functions); solved note for CSES 1745 *Money Sums*

### W3: Randomized Algorithms And Hashing

- [ ] `topics/advanced/probabilistic-analysis-tail-bounds/` (Theory-Led): indicator variables, linearity of expectation, Markov, Chebyshev, Chernoff, union bound, randomized quicksort expected comparisons, hiring problem, birthday bound for hash collisions; Schwartz-Zippel section
- [ ] `topics/math/primality-testing/` (Technique Leaf): Fermat test, Carmichael numbers, Miller-Rabin error `<= 1/4` per round, deterministic witness sets for 32-bit and 64-bit, `__int128` mulmod; move the content out of Pollard-Rho and link back; solved note for Library Checker *Primality Test*
- [ ] `topics/data-structures/hash-tables-universal-perfect/` (Technique Leaf): universal and 2-universal families, chaining expected cost, FKS two-level perfect hashing, cuckoo hashing, linear probing, `splitmix64` custom hash against anti-hash tests; templates `templates/data-structures/safe-unordered-map.cpp` and `templates/data-structures/cuckoo-hash.cpp`
- [ ] `topics/geometry/minimum-enclosing-circle/` (Technique Leaf): Welzl's algorithm, expected `O(n)` by backward analysis, numeric epsilon traps, Seidel's 2D LP as the sibling; solved note for SPOJ *ALIENS*; template `templates/geometry/min-enclosing-circle.cpp`
- [ ] `topics/foundations/selection-median-finding/` (Technique Leaf): quickselect expected linear time, median of medians worst-case linear time, Floyd-Rivest sampling, `std::nth_element` in practice
- [ ] String Hashing page: Rabin-Karp false-positive bound
- [ ] Randomized Algorithms hub: rewrite the Variant Chooser so it routes to all of the new leaves above

### W4: Optimization, Hardness, Approximation

- [ ] `topics/advanced/np-hardness-reductions/` (Theory-Led): decision vs optimization, certificates, Cook-Levin statement, reduction recipe (direction, gadget, both directions of correctness), worked chain SAT -> 3SAT -> IS -> clique / VC -> Ham cycle -> TSP, 3SAT -> 3-coloring, subset sum and partition, fine-grained hardness (SETH, 3SUM, OV) with Vassilevska Williams' survey as reading; link to Complexity And Hardness for the contest-facing "what to do instead" view
- [ ] `topics/advanced/metric-tsp-k-center/` (Theory-Led + small template): MST doubling with shortcutting, Christofides proof, why general TSP is not approximable, Karlin-Klein-Oveis Gharan as reading, k-center greedy 2-approx; template that runs MST-doubling and checks it against Held-Karp bitmask DP from [Bitmask DP](../topics/dp/bitmask-dp/README.md) on small random inputs
- [ ] Matching page: Hopcroft-Karp phase bound, König, Hall
- [ ] Flow page: Edmonds-Karp bound proof, near-linear max flow as reading only
- [ ] Simplex page: degeneracy and Bland's rule
- [ ] Optimization And Duality page: derive max-flow / min-cut and König as LP duals

### W5: Beyond-Course Canon

- [ ] work through the "Beyond The Course" table above, top to bottom

### W6: Missing Contest Core (From The Cross-Source Audit)

**Do this wave before W2 to W5.** These topics are expected by almost every CP reference, and today the repo has no page for them at all.

- [ ] `dp/longest-increasing-subsequence`: solved notes for CSES 1145 *Increasing Subsequence* and Library Checker *Longest Increasing Subsequence*
- [ ] `combinatorics/special-counting-sequences`: Catalan, Stirling, Bell, partitions, derangements; solved note for CSES 2064 *Bracket Sequences I*
- [ ] `foundations/patterns/ternary-search`
- [ ] `data-structures/sqrt-decomposition`
- [ ] `data-structures/segment-tree-dynamic-merging`
- [ ] `data-structures/2d-range-queries`
- [ ] `data-structures/cdq-divide-and-conquer`
- [ ] `graphs/functional-graphs`: solved note for CSES 1750 *Planets Queries I*
- [ ] `graphs/min-cut-modeling` (project selection, image segmentation, baseball elimination)
- [ ] `graphs/path-cover-dilworth`
- [ ] Shortest Paths page: difference constraints section
- [ ] `greedy/scheduling-exchange-arguments`
- [ ] DP Foundations page: weighted interval scheduling and segmented least squares worked examples
- [ ] `math/lagrange-interpolation`
- [ ] String Hashing page: XOR / Zobrist multiset hashing section
- [ ] FFT / NTT page: arbitrary-mod convolution section plus template
- [ ] `advanced/interactive-problems`

### W7: Medium-Priority Gaps

- [ ] every `W7` row in the Cross-Source Audit tables, area by area; do the `med-high` rows first

### W8: Breadth And Reading

- [ ] every `W8` row; most are a single section or a reading-only note, not a full page

## Definition Of Done For Every Item

A page or edit only counts as shipped when all of these hold:

1. Follows the [Topic Template](topic-template.md) archetype named above.
2. Has at least one proof sketch for correctness and one for the running time, not only a statement.
3. Has a template in `templates/` with the standard header (`Signal`, `Assumes`, `Exposes`, `Complexity`, `Main trap`, `Links`) and at least one solved note in `solutions/` when a real judge problem exists.
4. Every new `.cpp` compiles with `-std=c++17 -Wall -Wextra` and passes its sample input. Randomized and approximation templates also pass a stress test against a brute force.
5. Linked from its area hub `README.md`, the [Deep Topic Taxonomy](deep-topic-taxonomy.md), [Template Library](../template-library.md), and a hot sheet in `notebook/` when it is contest-relevant.
6. The catalog and site checks pass:

```bash
python3 scripts/generate_problem_catalog.py --validate-only
python3 scripts/generate_problem_catalog.py --check
python3 scripts/build_site_docs.py
mkdocs build --strict
```

## Effort Estimate

| Wave | New pages | Deepening edits | Rough size |
| --- | --- | --- | --- |
| W1 | 3 | 2 | medium |
| W2 | 2 | 3 | large (Monge / SMAWK is the hardest page) |
| W3 | 5 | 2 | large |
| W4 | 2 | 4 | medium (mostly prose and proofs) |
| W5 | 4 to 5 | 2 | medium |
| W6 | 14 | 5 | large, highest value per hour |
| W7 | about 17 | about 22 | very large; split it by area |
| W8 | about 6 | about 20 | medium, mostly short sections |

Recommended order: **W6 -> W1 -> W2 -> W3 -> W7 -> W4 -> W5 -> W8**.
