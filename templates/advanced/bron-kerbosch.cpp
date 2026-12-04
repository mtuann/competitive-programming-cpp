// Template: Bron-Kerbosch with pivoting (Tomita, Tanaka, Takahashi): list every maximal clique
// Signal: "count / list the maximal groups where everyone knows everyone", "largest clique" with n up to about
//         100 on a graph that is not adversarially dense; maximal independent sets = maximal cliques of the
//         complement graph.
// Assumes: vertices 0..n-1 with n <= 64 * W (W = 2 words: n <= 128); adj[v] is the set of v's neighbors in a simple
//          undirected graph (v not in adj[v]); sets are bitsets, bit v = vertex v (0-based).
// Exposes:
//   struct VSet                         a fixed-size bitset with set / reset / test / count / and / and-not / first
//   bron_kerbosch(adj, report)          calls report(R) once per maximal clique R; stops early (returns false)
//                                       as soon as report returns false
//   max_clique(adj)                     a maximum clique, by the same enumeration
// Complexity: O(3^(n/3)) calls in the worst case with this pivot (Tomita et al. 2006), matching the Moon-Moser
//             bound on the number of maximal cliques; O(W) per set operation, recursion depth <= n.
// Main trap: without the pivot, the search also walks through non-maximal cliques many times; a pivot u taken
//            from P only (not P u X) breaks the bound; reporting R when only P is empty (X not empty) prints cliques
//            that are not maximal.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/exact-exponential-algorithms/

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;
constexpr int W = 2;                                     // words per set: n <= 64 * W

struct VSet {
    u64 w[W] = {};
    void set(int v) { w[v >> 6] |= 1ULL << (v & 63); }
    void reset(int v) { w[v >> 6] &= ~(1ULL << (v & 63)); }
    bool test(int v) const { return w[v >> 6] >> (v & 63) & 1; }
    bool any() const {
        for (int i = 0; i < W; ++i)
            if (w[i]) return true;
        return false;
    }
    int count() const {
        int c = 0;
        for (int i = 0; i < W; ++i) c += __builtin_popcountll(w[i]);
        return c;
    }
    int first() const {                                  // smallest element, -1 if empty
        for (int i = 0; i < W; ++i)
            if (w[i]) return i * 64 + __builtin_ctzll(w[i]);
        return -1;
    }
    VSet operator&(const VSet &o) const {
        VSet r;
        for (int i = 0; i < W; ++i) r.w[i] = w[i] & o.w[i];
        return r;
    }
    VSet operator|(const VSet &o) const {
        VSet r;
        for (int i = 0; i < W; ++i) r.w[i] = w[i] | o.w[i];
        return r;
    }
    VSet minus(const VSet &o) const {
        VSet r;
        for (int i = 0; i < W; ++i) r.w[i] = w[i] & ~o.w[i];
        return r;
    }
};

// R: the clique so far; P: vertices that extend R (adjacent to all of R); X: vertices that extend R but whose
// cliques were already listed. R is maximal iff P and X are both empty.
template <class Report>
bool bk_rec(const vector<VSet> &adj, VSet &R, VSet P, VSet X, Report &report) {
    if (!P.any() && !X.any()) return report(R);
    int pivot = -1, best = -1;                           // the pivot: most neighbors in P, taken from P u X
    VSet PX = P | X;
    for (int u = PX.first(); u != -1; PX.reset(u), u = PX.first()) {
        int c = (P & adj[u]).count();
        if (c > best) best = c, pivot = u;
    }
    VSet cand = P.minus(adj[pivot]);                     // every maximal clique contains pivot or a non-neighbor
    for (int v = cand.first(); v != -1; cand.reset(v), v = cand.first()) {
        R.set(v);
        if (!bk_rec(adj, R, P & adj[v], X & adj[v], report)) return false;
        R.reset(v);
        P.reset(v), X.set(v);                            // cliques with v are done
    }
    return true;
}

template <class Report>
bool bron_kerbosch(const vector<VSet> &adj, Report report) {
    VSet R, P;
    for (int v = 0; v < (int)adj.size(); ++v) P.set(v);
    return bk_rec(adj, R, P, VSet(), report);
}

VSet max_clique(const vector<VSet> &adj) {
    VSet best;
    bron_kerbosch(adj, [&](const VSet &R) {
        if (R.count() > best.count()) best = R;
        return true;
    });
    return best;
}

int main() {
    // The 5-cycle 0-1-2-3-4 with the chord 0-2: maximal cliques {0,1,2}, {2,3}, {3,4}, {0,4}.
    int n = 5, edges[6][2] = {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 0}, {0, 2}};
    vector<VSet> adj(n);
    for (auto &e : edges) adj[e[0]].set(e[1]), adj[e[1]].set(e[0]);
    bron_kerbosch(adj, [&](const VSet &R) {
        for (int v = 0; v < n; ++v)
            if (R.test(v)) printf("%d ", v);
        puts("");
        return true;
    });
    printf("maximum clique size %d\n", max_clique(adj).count());
    return 0;
}
