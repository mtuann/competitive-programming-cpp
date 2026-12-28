// Template: parallel prefix sums (scan), simulated round by round on one CPU: Blelloch's work-efficient
//           exclusive scan (up-sweep, root reset, down-sweep) and the Hillis-Steele inclusive scan.
// Signal: "parallel prefix sum / scan", "work-efficient", "work and span (depth)", "PRAM", "up-sweep /
//         down-sweep"; in contests the same tree is the bottom-up segment tree and the sums are ordinary
//         prefix sums: this file teaches the parallel structure, it does not make anything faster.
// Assumes: a 0-based std::vector a[0..n-1] (n >= 0); op is ASSOCIATIVE (need not be commutative) with identity
//          id: op(id, x) = op(x, id) = x. Exclusive: out[i] = a[0] op ... op a[i-1], out[0] = id.
//          Inclusive: out[i] = a[0] op ... op a[i]. Operands keep their left-to-right order.
// Exposes: struct ParallelCost {work, span};
//          blelloch_exclusive_scan(a, op, id, cost = nullptr);
//          hillis_steele_inclusive_scan(a, op, cost = nullptr).
// Complexity: (EREW / CREW PRAM rounds; m = n rounded up to a power of two, L = log2 m):
//   Blelloch: work 2(m - 1) applications of op, span 2L + 1 rounds (L up, 1 reset, L down), EREW;
//   Hillis-Steele: work sum over rounds of (n - d), d = 1, 2, 4, ... < n, i.e. Theta(n log n);
//                  span ceil(log2 n) rounds, CREW (a[j] is read by processors j and j + d).
//   This sequential simulation runs in O(work) time and O(m) memory.
// Main trap: a round reads the values of the PREVIOUS round. Blelloch may update in place because the cells
//            touched by one round are disjoint; Hillis-Steele may not (an in-place ascending loop reads cells
//            already overwritten in the same round), so it uses two buffers.
// Demo output: the exclusive and inclusive scans of 3 1 7 0 4 1 6 3 with their work and span.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parallel-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/parallel-algorithms/parallelprefixsum/

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct ParallelCost {
    long long work = 0;  // applications of op
    long long span = 0;  // synchronous rounds
};

template <class T, class Op>
vector<T> blelloch_exclusive_scan(const vector<T>& a, Op op, T id, ParallelCost* cost = nullptr) {
    const size_t n = a.size();
    if (n == 0) return {};
    size_t m = 1;
    while (m < n) m <<= 1;
    vector<T> t(m, id);  // pad with the identity up to a power of two
    for (size_t i = 0; i < n; ++i) t[i] = a[i];
    ParallelCost c;

    // Up-sweep: round with block size 2s; every block [i, i + 2s) stores its total at its last cell.
    for (size_t s = 1; s < m; s <<= 1, ++c.span)
        for (size_t i = 0; i < m; i += 2 * s, ++c.work)  // one processor per block: disjoint cells
            t[i + 2 * s - 1] = op(t[i + s - 1], t[i + 2 * s - 1]);

    t[m - 1] = id;  // root reset: the prefix before the whole array is empty
    ++c.span;

    // Down-sweep: the last cell of each block of size 2s holds the prefix BEFORE the block.
    for (size_t s = m >> 1; s > 0; s >>= 1, ++c.span)
        for (size_t i = 0; i < m; i += 2 * s, ++c.work) {
            const size_t l = i + s - 1, r = i + 2 * s - 1;
            T left_sum = t[l];
            t[l] = t[r];                  // left half: same prefix as the block
            t[r] = op(t[r], left_sum);    // right half: prefix, then the left half (order kept)
        }

    if (cost) *cost = c;
    t.resize(n);
    return t;
}

template <class T, class Op>
vector<T> hillis_steele_inclusive_scan(const vector<T>& a, Op op, ParallelCost* cost = nullptr) {
    const size_t n = a.size();
    vector<T> cur = a, nxt(n);
    ParallelCost c;
    for (size_t d = 1; d < n; d <<= 1, ++c.span) {
        for (size_t i = 0; i < n; ++i)  // every processor reads the previous round (cur), writes nxt
            if (i >= d) nxt[i] = op(cur[i - d], cur[i]), ++c.work;
            else nxt[i] = cur[i];
        swap(cur, nxt);
    }
    if (cost) *cost = c;
    return cur;
}

int main() {
    vector<long long> a = {3, 1, 7, 0, 4, 1, 6, 3};
    auto add = [](long long x, long long y) { return x + y; };
    ParallelCost cb, ch;
    vector<long long> ex = blelloch_exclusive_scan(a, add, 0LL, &cb);
    vector<long long> in = hillis_steele_inclusive_scan(a, add, &ch);
    for (long long x : ex) printf("%lld ", x);
    printf("| work %lld span %lld\n", cb.work, cb.span);  // 0 3 4 11 11 15 16 22 | work 14 span 7
    for (long long x : in) printf("%lld ", x);
    printf("| work %lld span %lld\n", ch.work, ch.span);  // 3 4 11 11 15 16 22 25 | work 17 span 3
    return 0;
}
