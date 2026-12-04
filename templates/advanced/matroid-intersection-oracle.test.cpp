// Stress test for matroid intersection.
// Random pairs of matroids on n <= 9 elements, chosen from: partition (groups with capacities 1-2), graphic
// (random edges on 4 vertices, loops and parallel edges included), linear over GF(2) (3-bit vectors, zero allowed),
// uniform (at most r elements). Against a brute force over all subsets:
//   1. matroid_intersection_maximum returns a common independent set of the largest size;
//   2. the min-max certificate: with U = the elements that can reach a dst node in the final exchange graph,
//      r1(U) + r2(ground - U) = |Y| (Edmonds' theorem; it proves Y is largest);
//   3. weighted_matroid_intersection: best[k] equals the brute-force maximum weight with exactly k elements for every
//      k, and the returned set is common independent with weight best[r] (negative weights included).
// Then the demo, and the rainbow-forest example of the page (5 vertices, 6 colored edges, answer 4).
#define main template_demo_main
#include "matroid-intersection-oracle.cpp"
#undef main

#include <algorithm>
#include <array>
#include <cassert>
#include <numeric>
#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct RandomMatroid {
    int type = 0;
    vector<int> group, cap;            // partition
    vector<pair<int, int>> edge;       // graphic
    vector<int> vec;                   // linear
    int r = 0;                         // uniform
    bool operator()(const vector<int>& s) const {
        if (type == 0) {
            vector<int> used(cap.size(), 0);
            for (int x : s)
                if (++used[group[x]] > cap[group[x]]) return false;
            return true;
        }
        if (type == 1) {
            vector<int> p(5);
            iota(p.begin(), p.end(), 0);
            function<int(int)> f = [&](int x) { return p[x] == x ? x : p[x] = f(p[x]); };
            for (int x : s) {
                int a = f(edge[x].first), b = f(edge[x].second);
                if (a == b) return false;
                p[a] = b;
            }
            return true;
        }
        if (type == 2) {
            vector<int> basis(3, 0);
            for (int x : s) {
                int v = vec[x];
                for (int b = 2; b >= 0 && v; --b)
                    if (v >> b & 1) {
                        if (!basis[b]) { basis[b] = v; v = -1; break; }
                        v ^= basis[b];
                    }
                if (v != -1) return false;  // reduced to 0: dependent
            }
            return true;
        }
        return (int)s.size() <= r;
    }
};

RandomMatroid make(int n) {
    RandomMatroid m;
    m.type = (int)rnd(0, 3);
    int G = (int)rnd(1, 4);
    m.cap.resize(G);
    for (auto& c : m.cap) c = (int)rnd(1, 2);
    for (int i = 0; i < n; ++i) m.group.push_back((int)rnd(0, G - 1));
    for (int i = 0; i < n; ++i) m.edge.push_back({(int)rnd(0, 4), (int)rnd(0, 4)});
    for (int i = 0; i < n; ++i) m.vec.push_back((int)rnd(0, 7));
    m.r = (int)rnd(0, n);
    return m;
}

int rank_of(const RandomMatroid& m, const vector<int>& s) {  // greedy is exact for a matroid
    vector<int> cur;
    for (int x : s) {
        cur.push_back(x);
        if (!m(cur)) cur.pop_back();
    }
    return cur.size();
}

int main() {
    for (int it = 0; it < 6000; ++it) {
        int n = (int)rnd(1, 9);
        RandomMatroid m1 = make(n), m2 = make(n);
        vector<long long> w(n);
        for (auto& x : w) x = rnd(-5, 9);
        // brute force: best weight for every size
        const long long NONE = LLONG_MIN;
        vector<long long> bw(n + 1, NONE);
        for (int mask = 0; mask < (1 << n); ++mask) {
            vector<int> s;
            long long sw = 0;
            for (int i = 0; i < n; ++i)
                if (mask >> i & 1) s.push_back(i), sw += w[i];
            if (m1(s) && m2(s)) bw[s.size()] = max(bw[s.size()], sw);
        }
        int r = 0;
        while (r + 1 <= n && bw[r + 1] != NONE) ++r;
        // 1. largest size
        vector<int> y = matroid_intersection_maximum(n, m1, m2);
        if ((int)y.size() != r || !m1(y) || !m2(y)) { cerr << "size mismatch it=" << it << '\n'; return 1; }
        // 2. certificate
        vector<char> in(n, 0);
        for (int x : y) in[x] = 1;
        Exchange g = build_exchange(in, m1, m2);
        vector<char> reach(n, 0);  // can reach a dst node
        for (int x = 0; x < n; ++x) reach[x] = g.dst[x];
        for (bool changed = true; changed;) {
            changed = false;
            for (int u = 0; u < n; ++u)
                for (int v : g.adj[u])
                    if (reach[v] && !reach[u]) reach[u] = 1, changed = true;
        }
        vector<int> U, rest;
        for (int x = 0; x < n; ++x) (reach[x] ? U : rest).push_back(x);
        for (int x = 0; x < n; ++x)
            if (g.src[x] && reach[x]) { cerr << "path left it=" << it << '\n'; return 1; }
        if (rank_of(m1, U) + rank_of(m2, rest) != r) { cerr << "certificate it=" << it << '\n'; return 1; }
        // 3. weighted
        WeightedResult res = weighted_matroid_intersection(n, w, m1, m2);
        if ((int)res.best.size() != r + 1) { cerr << "weighted size it=" << it << '\n'; return 1; }
        for (int k = 0; k <= r; ++k)
            if (res.best[k] != bw[k]) { cerr << "weighted mismatch it=" << it << " k=" << k << '\n'; return 1; }
        long long sw = 0;
        for (int x : res.set) sw += w[x];
        if ((int)res.set.size() != r || !m1(res.set) || !m2(res.set) || sw != bw[r]) { cerr << "weighted set it=" << it << '\n'; return 1; }
    }
    // the demo: a maximum bipartite matching of size 2
    {
        vector<pair<int, int>> edges = {{0, 0}, {0, 1}, {1, 0}};
        auto side = [&](int s) {
            return [&, s](const vector<int>& sub) {
                vector<int> used(2, 0);
                for (int id : sub)
                    if (used[s == 0 ? edges[id].first : edges[id].second]++) return false;
                return true;
            };
        };
        assert(matroid_intersection_maximum(3, side(0), side(1)) == vector<int>({1, 2}));
    }
    // the page's rainbow forest: edges (u, v, color); greedy gets 3, the answer is 4 (the last round needs a 5-node path)
    {
        vector<array<int, 3>> e = {{0, 1, 2}, {1, 4, 3}, {1, 2, 4}, {0, 4, 1}, {2, 4, 2}, {2, 3, 4}};
        auto forest = [&](const vector<int>& s) {
            vector<int> p(5);
            iota(p.begin(), p.end(), 0);
            function<int(int)> f = [&](int x) { return p[x] == x ? x : p[x] = f(p[x]); };
            for (int x : s) {
                int a = f(e[x][0]), b = f(e[x][1]);
                if (a == b) return false;
                p[a] = b;
            }
            return true;
        };
        auto colors = [&](const vector<int>& s) {
            vector<int> used(5, 0);
            for (int x : s)
                if (used[e[x][2]]++) return false;
            return true;
        };
        assert(matroid_intersection_maximum(6, forest, colors) == vector<int>({1, 3, 4, 5}));
    }
    cout << "ok\n";
    return 0;
}
