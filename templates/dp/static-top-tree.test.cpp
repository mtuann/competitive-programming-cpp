// Stress test: StaticTopTree against a naive recompute of the tree DP after every update, on random trees of
// many shapes (random, path, star, binary heap, caterpillar, sqrt chains, broom, relabeled vertices, other
// roots) with n = 1..80, for two DPs: the demo's ABC351 G hash (affine paths, products of children, zeros
// included) and the maximum-weight independent set written with boundary states (no matrix, no subtraction).
// Also: the depth of the cluster tree stays within the proven bound 8 log2(n) + 2 on every shape at n = 2^17
// and on the recursive tree that makes a split by piece count reach depth 149 (the weighted split gives 32-48),
// and the page's worked example (315, then 75 after A_5 = 1).
#define main template_demo_main
#include "static-top-tree.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <random>

mt19937_64 rng(20261204);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Recursive tree: a heavy path of about s/2 vertices whose TOP vertex carries the same structure of about s/2
// vertices as a light subtree. A split by piece count puts that top vertex at depth log(s/2) in every chain.
void recursive(int s, int above, vector<int>& par, int& cnt) {
    int len = s / 2 + 1, first = 0, prev = above;
    if (len > s) len = s;
    for (int i = 0; i < len; ++i) {
        par[++cnt] = prev, prev = cnt;
        if (!first) first = cnt;
    }
    if (s > len) recursive(s - len, first, par, cnt);
}

// parent of each vertex 2..n in a tree rooted at 1 (parent < child before relabeling)
vector<int> shape_parents(int n, int shape) {
    vector<int> par(n + 1, 0);
    if (shape == 8) {
        int cnt = 0;
        recursive(n, 0, par, cnt);
        return par;
    }
    int k = max(1, (int)sqrt((double)n));
    for (int i = 2; i <= n; ++i) {
        switch (shape) {
            case 0: par[i] = (int)rnd(1, i - 1); break;                       // random
            case 1: par[i] = i - 1; break;                                    // path
            case 2: par[i] = 1; break;                                        // star
            case 3: par[i] = i / 2; break;                                    // binary heap
            case 4: par[i] = (i % 2 == 0) ? max(1, i - 2) : i - 1; break;     // caterpillar
            case 5: par[i] = (i - 1 <= k) ? 1 : i - k; break;                 // about sqrt(n) chains
            case 6: par[i] = (i <= n / 2) ? i - 1 : (int)rnd(n / 2 > 1 ? n / 2 : 1, i - 1); break;  // broom
            default: par[i] = (int)rnd(max(1, i - 3), i - 1); break;          // deep random (7)
        }
    }
    return par;
}

// adjacency of a random tree of the given shape, with vertices relabeled at random; returns the root too
pair<vector<vector<int>>, int> random_tree(int n, int shape, bool relabel) {
    vector<int> par = shape_parents(n, shape), lab(n + 1);
    for (int i = 0; i <= n; ++i) lab[i] = i;
    if (relabel) shuffle(lab.begin() + 1, lab.end(), rng);
    vector<vector<int>> adj(n + 1);
    for (int i = 2; i <= n; ++i) adj[lab[i]].push_back(lab[par[i]]), adj[lab[par[i]]].push_back(lab[i]);
    for (auto& a : adj) shuffle(a.begin(), a.end(), rng);
    return {adj, lab[1]};
}

vector<int> bfs_parents(const vector<vector<int>>& adj, int root, vector<int>& order) {
    int n = (int)adj.size() - 1;
    vector<int> par(n + 1, 0);
    order.assign(1, root);
    for (size_t i = 0; i < order.size(); ++i)
        for (int u : adj[order[i]])
            if (u != par[order[i]]) par[u] = order[i], order.push_back(u);
    return par;
}

long long naive_hash(const vector<vector<int>>& adj, int root, const vector<long long>& A) {
    vector<int> order, par = bfs_parents(adj, root, order);
    int n = (int)adj.size() - 1;
    vector<long long> prod(n + 1, 1), f(n + 1);
    vector<bool> leaf(n + 1, true);
    for (int i = n - 1; i >= 0; --i) {
        int v = order[i];
        f[v] = leaf[v] ? A[v] : (A[v] + prod[v]) % MOD;
        if (par[v]) prod[par[v]] = prod[par[v]] * f[v] % MOD, leaf[par[v]] = false;
    }
    return f[root];
}

// Maximum-weight independent set as a static top tree: a Path stores best[s][t] = best weight inside the
// cluster when its top vertex has state s and its bottom vertex (the parent of the hole) has state t; a Point
// stores (best with the hanging subtree roots free, best with all of them not taken).
static constexpr long long NEG = -(1LL << 60);
struct MisOps {
    struct Path { long long d[2][2] = {{0, NEG}, {NEG, 0}}; };
    struct Point { long long any = 0, none = 0; };
    vector<long long> w;
    Path vertex(int v) { return add_vertex(Point{}, v); }
    Path add_vertex(const Point& l, int v) {
        Path p;
        p.d[0][0] = l.any, p.d[1][1] = w[v] + l.none, p.d[0][1] = p.d[1][0] = NEG;
        return p;
    }
    Point add_edge(const Path& p) {
        long long top0 = max(p.d[0][0], p.d[0][1]), top1 = max(p.d[1][0], p.d[1][1]);
        return {max(top0, top1), top0};
    }
    Path compress(const Path& a, const Path& b) {  // a's bottom is the parent of b's top: not both taken
        Path r;
        for (int s = 0; s < 2; ++s)
            for (int t = 0; t < 2; ++t) {
                r.d[s][t] = NEG;
                for (int x = 0; x < 2; ++x)
                    for (int y = 0; y < 2; ++y)
                        if (!(x == 1 && y == 1) && a.d[s][x] > NEG && b.d[y][t] > NEG)
                            r.d[s][t] = max(r.d[s][t], a.d[s][x] + b.d[y][t]);
            }
        return r;
    }
    Point rake(const Point& a, const Point& b) { return {a.any + b.any, a.none + b.none}; }
};

long long mis_answer(const MisOps::Path& p) {
    long long best = NEG;
    for (auto& row : p.d) for (long long x : row) best = max(best, x);
    return best;
}

long long naive_mis(const vector<vector<int>>& adj, int root, const vector<long long>& w) {
    vector<int> order, par = bfs_parents(adj, root, order);
    int n = (int)adj.size() - 1;
    vector<long long> f0(n + 1, 0), f1(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {
        int v = order[i];
        f1[v] += w[v];
        if (par[v]) f0[par[v]] += max(f0[v], f1[v]), f1[par[v]] += f0[v];
    }
    return max(f0[root], f1[root]);
}

int main() {
    // the page's worked example: edges 1-2, 1-3, 2-4, 2-5, 3-6, A = 3 2 5 4 6 7
    {
        vector<vector<int>> adj(7);
        for (auto [u, v] : vector<pair<int, int>>{{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 6}})
            adj[u].push_back(v), adj[v].push_back(u);
        HashOps ops;
        ops.A = {0, 3, 2, 5, 4, 6, 7};
        StaticTopTree<HashOps> t(adj, ops);
        assert(t.answer().b == 315);
        assert(t.heavy[1] == 2 && t.heavy[2] == 4 && t.heavy[3] == 6);
        assert(t.type.size() == 11 && t.depth() == 4);
        ops.A[5] = 1, t.update(5);
        assert(t.answer().b == 75);
        MisOps mo;
        mo.w = {0, 3, 2, 5, 4, 6, 7};
        StaticTopTree<MisOps> m(adj, mo);
        assert(mis_answer(m.answer()) == 20);
        mo.w[5] = 1, m.update(5);
        assert(mis_answer(m.answer()) == 15);
        mo.w[6] = 1, m.update(6);
        assert(mis_answer(m.answer()) == 10);
    }
    // random trees, random updates, naive recompute after each
    for (int iter = 0; iter < 3000; ++iter) {
        int n = (int)rnd(1, iter < 1500 ? 12 : 80), shape = iter % 9;
        auto [adj, root] = random_tree(n, shape, iter % 3 != 0);
        if (iter % 5 == 4) root = (int)rnd(1, n);  // any vertex may be the root
        HashOps h;
        h.A.assign(n + 1, 0);
        bool zeros = iter % 4 == 1;  // many zero values: products of children become 0
        for (int v = 1; v <= n; ++v) h.A[v] = zeros ? rnd(0, 2) : rnd(0, MOD - 1);
        MisOps mo;
        mo.w.assign(n + 1, 0);
        long long lim = iter % 2 ? 1000000000LL : 10;
        for (int v = 1; v <= n; ++v) mo.w[v] = rnd(-lim, lim);
        StaticTopTree<HashOps> t(adj, h, root);
        StaticTopTree<MisOps> m(adj, mo, root);
        assert(t.answer().b == naive_hash(adj, root, h.A));
        assert(mis_answer(m.answer()) == naive_mis(adj, root, mo.w));
        for (int q = 0; q < 20; ++q) {
            int v = (int)rnd(1, n);
            h.A[v] = zeros ? rnd(0, 2) : rnd(0, MOD - 1), t.update(v);
            mo.w[v] = rnd(-lim, lim), m.update(v);
            assert(t.answer().b == naive_hash(adj, root, h.A));
            assert(mis_answer(m.answer()) == naive_mis(adj, root, mo.w));
        }
    }
    // depth of the cluster tree on large trees of every shape
    for (int shape = 0; shape < 9; ++shape) {
        int n = 1 << 17;
        auto [adj, root] = random_tree(n, shape, true);
        HashOps h;
        h.A.assign(n + 1, 1);
        StaticTopTree<HashOps> t(adj, h, root);
        int d = t.depth(), bound = 8 * 17 + 2;
        if (d > bound) {
            cerr << "shape " << shape << ": depth " << d << " > " << bound << '\n';
            return 1;
        }
    }
    cout << "static-top-tree: all tests passed\n";
}
