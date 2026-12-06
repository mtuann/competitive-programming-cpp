// Template: parallel binary search (many "first time when ..." questions answered together)
// Signal: T events happen in a fixed order; each of q queries asks for the first moment t (after events 1..t)
// at which its condition holds, the condition is monotone in t (false ... false true ... true), and one
// sweep over the events with a cheap structure can test many queries at their own moments.
// Assumes: events are numbered 1..T and applied in that order; moment t means "after events 1..t" (t = 0: none);
// check(j) tests query j (ids 0..q-1, input order) on the current state. first_true idiom: per query, lo is a
// moment known to be false, hi one known to be true, the answer is in (lo, hi]; lo starts at -1 and hi at T + 1,
// a virtual moment where every condition is true. Answer T + 1 means "never".
// Exposes: parallel_binary_search(q, T, reset, apply, check) -> vector<int> answers in input order;
// DSU (vertices 1..n, iterative find) for the demo.
// Complexity: ceil(log2(T + 2)) rounds; each round costs one reset, T calls of apply, q calls of check and
// O(T + q) bucketing: O(log T * (reset + T * apply + q * check)) time, O(T + q) extra memory.
// Main trap: not resetting the state between rounds, and a non-monotone condition (then the answer is garbage).
// Demo: CSES 2101 New Roads Queries on its sample (prints 2 -1 4).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/parallel-binary-search/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/parallel-binary-search/newroadsqueries/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

template <class Reset, class Apply, class Check>
vector<int> parallel_binary_search(int q, int T, Reset reset, Apply apply, Check check) {
    vector<int> lo(q, -1), hi(q, T + 1);  // answer of query j is in (lo[j], hi[j]]
    vector<int> start(T + 2), order(q);
    while (true) {
        // bucket the open queries by mid with a counting sort (mid is in [0, T])
        fill(start.begin(), start.end(), 0);
        int open = 0;
        for (int j = 0; j < q; ++j)
            if (hi[j] - lo[j] > 1) ++start[(lo[j] + hi[j]) / 2 + 1], ++open;
        if (open == 0) break;
        for (int t = 0; t <= T; ++t) start[t + 1] += start[t];
        vector<int> pos(start.begin(), start.end() - 1);
        for (int j = 0; j < q; ++j)
            if (hi[j] - lo[j] > 1) order[pos[(lo[j] + hi[j]) / 2]++] = j;

        reset();  // a fresh state: no events applied
        for (int t = 0; t <= T; ++t) {
            if (t > 0) apply(t);  // the state now holds events 1..t
            for (int k = start[t]; k < start[t + 1]; ++k) {
                int j = order[k];
                if (check(j)) hi[j] = t;  // true at mid: the answer is <= mid
                else lo[j] = t;           // false at mid: the answer is > mid
            }
        }
    }
    return hi;
}

struct DSU {  // vertices 1..n
    vector<int> parent, size;
    explicit DSU(int n) : parent(n + 1), size(n + 1, 1) { iota(parent.begin(), parent.end(), 0); }
    void reset() {
        iota(parent.begin(), parent.end(), 0);
        fill(size.begin(), size.end(), 1);
    }
    int find(int x) {
        int r = x;
        while (parent[r] != r) r = parent[r];
        while (parent[x] != r) {
            int nxt = parent[x];
            parent[x] = r;
            x = nxt;
        }
        return r;
    }
    void unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
    }
};

int main() {
    // CSES 2101 sample: roads are built on days 1..m; the first day after which a and b are connected?
    int n = 5;
    vector<pair<int, int>> road = {{0, 0}, {1, 2}, {2, 3}, {1, 3}, {2, 5}};  // road[1..m]
    vector<pair<int, int>> query = {{1, 3}, {3, 4}, {3, 5}};
    int m = 4, q = 3;
    DSU dsu(n);
    vector<int> ans = parallel_binary_search(
        q, m, [&] { dsu.reset(); }, [&](int t) { dsu.unite(road[t].first, road[t].second); },
        [&](int j) { return dsu.find(query[j].first) == dsu.find(query[j].second); });
    for (int j = 0; j < q; ++j) cout << (ans[j] == m + 1 ? -1 : ans[j]) << ' ';  // 2 -1 4
    cout << '\n';
    return 0;
}
