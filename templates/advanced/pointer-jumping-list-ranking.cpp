// Template: pointer jumping (Wyllie's list ranking), simulated round by round on one CPU.
// Signal: "list ranking", "distance to the end of a linked list", "pointer jumping / pointer doubling",
//         "every node finds its root in O(log n) parallel rounds"; in contests the same doubling table is binary
//         lifting (k-th successor, k-th ancestor) and Codeforces 291D Parallel Programming asks for it directly.
// Assumes: nodes 0..n-1 (0-based vector); nxt[v] is v's successor and a root (the tail of a list) points to
//          itself, so nxt describes a forest of in-trees (one list = one path); w[v] is the weight of the edge
//          v -> nxt[v]; the weight of a root is ignored (treated as 0).
// Exposes: struct JumpCost {work, span};
//          pointer_jumping(nxt, w, cost = nullptr) -> {dist, root}: dist[v] = sum of edge weights on the path from
//          v to its root, root[v] = that root. With w = 1 on a list, dist[v] is the rank (distance to the tail).
// Complexity: R = ceil(log2(n - 1)) rounds for n >= 2 (0 rounds when n <= 2), the span; n operations per round,
//             so work n * R = Theta(n log n), not work-efficient (one sequential pass costs O(n)); CREW PRAM, since
//             a root is read by many nodes at once; O(n) memory.
// Main trap: the addition must use the OLD successor: d[v] + d[p[v]] goes with p[p[v]] read in the same round.
//            Jumping first (p[v] = p[p[v]]) and then adding d[p[v]] skips a stretch. Two buffers make every round
//            read the previous round, as the PRAM does. (Unlike a scan, an in-place update with the right
//            statement order is still correct: each update keeps the invariant, it only jumps farther.)
// Demo output: the ranks of the list 3 -> 0 -> 4 -> 1 -> 2 (tail 2) and the cost.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parallel-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/parallel-algorithms/parallelprogramming/

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct JumpCost {
    long long work = 0;  // node-operations (one addition and one pointer copy each)
    long long span = 0;  // synchronous rounds
};

pair<vector<long long>, vector<int>> pointer_jumping(const vector<int>& nxt, const vector<long long>& w,
                                                     JumpCost* cost = nullptr) {
    const int n = (int)nxt.size();
    vector<int> p = nxt, p2(n);
    vector<long long> d(n), d2(n);
    for (int v = 0; v < n; ++v) d[v] = (p[v] == v ? 0 : w[v]);
    JumpCost c;
    // After round t, p[v] is 2^t steps ahead of v (or the root) and d[v] is the weight of that stretch.
    for (long long reach = 1; reach < n - 1; reach <<= 1, ++c.span) {  // a path has at most n - 1 edges
        for (int v = 0; v < n; ++v, ++c.work) {  // processor v reads the old p, d; writes p2[v], d2[v]
            d2[v] = d[v] + d[p[v]];               // a root has d = 0 and p = itself: adding it changes nothing
            p2[v] = p[p[v]];
        }
        swap(p, p2), swap(d, d2);
    }
    if (cost) *cost = c;
    return {d, p};
}

int main() {
    // list 3 -> 0 -> 4 -> 1 -> 2, tail 2
    vector<int> nxt = {4, 2, 2, 0, 1};
    vector<long long> w(5, 1);
    JumpCost c;
    auto [rank, root] = pointer_jumping(nxt, w, &c);
    for (int v = 0; v < 5; ++v) printf("rank[%d] = %lld (tail %d)\n", v, rank[v], root[v]);
    printf("work %lld span %lld\n", c.work, c.span);  // ranks 3 1 0 4 2, work 10, span 2
    return 0;
}
