// Template: divide and conquer over a monotone boundary with a rollback DSU (BOI 2020 Joker).
// Signal: queries "remove the edges with indices in [l, r]; is the rest bipartite / acyclic / ...", where the property
//         is monotone (removing more edges never breaks it), so last[l] = the smallest r that works is non-decreasing
//         in l; or any "for every l, the smallest good r" where testing one pair costs a scan but the state can be
//         built incrementally and undone.
// Assumes: vertices 1..n, edges 1..m (edge e = (eu[e], ev[e])); a query (l, r) removes edges l..r, 1 <= l <= r <= m.
// Exposes: ParityDSU: add(u, v) adds the edge if it keeps the graph bipartite and returns true, else changes nothing
//          and returns false; snapshot(), rollback(snap).
//          joker_last(n, eu, ev): vector last[1..m]: the smallest r >= l such that the edges outside [l, r] form a
//          bipartite graph, or m + 1 if none. A query (l, r) has an odd cycle exactly when r < last[l].
// How: rec(l1, l2, r1, r2) knows last[l] in [r1, r2] for l in [l1, l2] and starts with the edges 1..l1-1 and
//      r2+1..m in the DSU. It finds last[mid] by adding l1..mid-1 and then edges from r2 downwards until one fails,
//      rolls back, and recurses on the two halves with the narrowed ranges, adding the edges each half needs.
// Complexity: every level of the recursion adds O(m) edges in total, so O(m log m log n) time and O(n + m) memory.
// Main trap: path compression (rollback restores a wrong forest); forgetting that the prefix 1..mid-1 alone can be
//            non-bipartite (then last = m + 1 for mid and for everything to its right).
// Demo input: BOI 2020 Joker: N M Q, M edges, Q queries "l r"; output YES if an odd cycle survives, else NO.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu-rollback/

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct ParityDSU {
    vector<int> parent, sz, par;  // par[x] = color of x xor color of parent[x]
    vector<int> hist;             // attached roots, in union order

    explicit ParityDSU(int n) : parent(n + 1), sz(n + 1, 1), par(n + 1, 0) {
        for (int i = 0; i <= n; ++i) parent[i] = i;
    }
    pair<int, int> find(int x) const {  // (root, color of x relative to the root); no path compression
        int c = 0;
        while (parent[x] != x) c ^= par[x], x = parent[x];
        return {x, c};
    }
    bool add(int u, int v) {
        auto [a, ca] = find(u);
        auto [b, cb] = find(v);
        if (a == b) return ca != cb;  // same component: fine iff the colors already differ
        if (sz[a] < sz[b]) swap(a, b);
        parent[b] = a;
        par[b] = ca ^ cb ^ 1;  // makes color(u) != color(v)
        sz[a] += sz[b];
        hist.push_back(b);
        return true;
    }
    int snapshot() const { return static_cast<int>(hist.size()); }
    void rollback(int snap) {
        while (static_cast<int>(hist.size()) > snap) {
            int b = hist.back();
            hist.pop_back();
            sz[parent[b]] -= sz[b];
            parent[b] = b;
            par[b] = 0;
        }
    }
};

// eu, ev are 1-based: edge e = (eu[e], ev[e]) for e = 1..m.
vector<int> joker_last(int n, const vector<int>& eu, const vector<int>& ev) {
    int m = static_cast<int>(eu.size()) - 1;
    vector<int> last(m + 2, m + 1);
    ParityDSU dsu(n);
    // Adds edges from, from + step, ..., to (step = +1 or -1; empty when from is past to); false at the first failure.
    auto add_range = [&](int from, int to, int step) {
        for (int e = from; step > 0 ? e <= to : e >= to; e += step)
            if (!dsu.add(eu[e], ev[e])) return false;
        return true;
    };
    // Invariant: the DSU holds edges 1..l1-1 and r2+1..m, and last[l] is in [r1, r2] for all l in [l1, l2].
    auto rec = [&](auto&& self, int l1, int l2, int r1, int r2) -> void {
        if (l1 > l2) return;
        int mid = (l1 + l2) / 2, snap = dsu.snapshot();
        int best = m + 1;
        if (add_range(l1, mid - 1, +1)) {        // now edges 1..mid-1 and r2+1..m: the graph outside [mid, r2]
            int r = r2 <= m ? r2 : m;        // outside [mid, m] = the prefix only, bipartite here
            while (r - 1 >= mid && r - 1 >= r1 && dsu.add(eu[r], ev[r])) --r;  // adding edge r leaves [mid, r - 1]
            best = r;
        }
        last[mid] = best;
        dsu.rollback(snap);
        // Left half: last[l] in [r1, best]; needs edges best+1..r2 (a subgraph of a bipartite graph, never fails).
        if (best <= m) add_range(r2 <= m ? r2 : m, best + 1, -1);
        self(self, l1, mid - 1, r1, best);
        dsu.rollback(snap);
        // Right half: last[l] in [max(best, mid + 1), r2]; needs edges l1..mid.
        // If edges 1..mid already contain an odd cycle, every last[l] on the right stays m + 1 (the initial value).
        if (add_range(l1, mid, +1)) self(self, mid + 1, l2, best > mid + 1 ? best : mid + 1, r2);
        dsu.rollback(snap);
    };
    rec(rec, 1, m, 1, m + 1);
    return last;
}

int main() {
    int n, m, q;
    if (scanf("%d %d %d", &n, &m, &q) != 3) return 0;
    vector<int> eu(m + 1), ev(m + 1);
    for (int e = 1; e <= m; ++e) scanf("%d %d", &eu[e], &ev[e]);
    vector<int> last = joker_last(n, eu, ev);
    while (q--) {
        int l, r;
        scanf("%d %d", &l, &r);
        puts(r < last[l] ? "YES" : "NO");
    }
    // sample: 6 8 2 / edges 1-3 1-5 1-6 2-5 2-6 3-4 3-5 5-6 / queries 4 8, 4 7 -> NO, YES
    return 0;
}
