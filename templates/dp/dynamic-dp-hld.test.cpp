// Stress test: DynamicDP (maximum-weight independent set under point updates) against the plain tree DP rerun
// after every update, on random trees of many shapes (random, path, star, binary heap, sqrt chains, relabeled
// vertices) with n = 1..60, negative and positive weights; the (max, +) product against its definition and its
// associativity (also with NEG entries); non-commutativity of the product; the demo sample of the page.
#define main template_demo_main
#include "dynamic-dp-hld.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

long long brute(int n, const vector<vector<int>>& adj, const vector<long long>& w) {
    vector<int> order{1}, parent(n + 1, 0);
    for (size_t i = 0; i < order.size(); ++i)
        for (int u : adj[order[i]])
            if (u != parent[order[i]]) parent[u] = order[i], order.push_back(u);
    vector<long long> f0(n + 1, 0), f1(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {
        int v = order[i];
        f1[v] += w[v];
        if (parent[v]) f0[parent[v]] += max(f0[v], f1[v]), f1[parent[v]] += f0[v];
    }
    return max(f0[1], f1[1]);
}

// exhaustive check of the DP itself on tiny trees: every subset, independent or not
long long exhaustive(int n, const vector<vector<int>>& adj, const vector<long long>& w) {
    long long best = 0;
    for (int s = 0; s < (1 << n); ++s) {
        bool ok = true;
        long long sum = 0;
        for (int v = 1; v <= n && ok; ++v)
            if (s >> (v - 1) & 1) {
                sum += w[v];
                for (int u : adj[v]) if (s >> (u - 1) & 1) ok = false;
            }
        if (ok) best = max(best, sum);
    }
    return best;
}

Mat randMat() {
    Mat m;
    for (auto& r : m.a)
        for (auto& x : r) x = rng() % 5 == 0 ? NEG : rnd(-1000, 1000);
    return m;
}

int main() {
    // (max, +) product: definition, associativity, not commutative
    for (int it = 0; it < 2000; ++it) {
        Mat a = randMat(), b = randMat(), c = randMat();
        Mat ab = mul(a, b);
        for (int i = 0; i < 2; ++i)
            for (int j = 0; j < 2; ++j) {
                long long want = NEG;
                for (int k = 0; k < 2; ++k)
                    if (a.a[i][k] > NEG && b.a[k][j] > NEG) want = max(want, a.a[i][k] + b.a[k][j]);
                assert(ab.a[i][j] == want);
            }
        Mat l = mul(ab, c), r = mul(a, mul(b, c));
        for (int i = 0; i < 2; ++i)
            for (int j = 0; j < 2; ++j) assert(l.a[i][j] == r.a[i][j]);
    }
    {
        Mat x{{{0, 0}, {5, NEG}}}, y{{{1, 1}, {0, NEG}}};  // two vertex matrices of the page's figure style
        Mat xy = mul(x, y), yx = mul(y, x);
        assert(xy.a[1][0] != yx.a[1][0] || xy.a[0][0] != yx.a[0][0]);
    }
    {
        // the page's worked example: edges 1-2 1-3 2-4 2-5 3-6, weights 3 2 5 4 6 7; then w[5] = 1, w[6] = 1
        vector<vector<int>> adj(7);
        auto add = [&](int u, int v) { adj[u].push_back(v), adj[v].push_back(u); };
        add(1, 2), add(1, 3), add(2, 4), add(2, 5), add(3, 6);
        vector<long long> w = {0, 3, 2, 5, 4, 6, 7};
        DynamicDP d(adj, w);
        assert(d.heavy[1] == 2 && d.heavy[2] == 4 && d.heavy[3] == 6);  // chains 1-2-4, 3-6, 5
        assert(d.g0[1] == 7 && d.g1[1] == 10 && d.g0[2] == 6 && d.g1[2] == 2);
        assert(d.chain(1) == make_pair(17LL, 20LL) && d.answer() == 20);  // {1, 4, 5, 6}
        d.set(5, 1);
        assert(d.chain(1) == make_pair(12LL, 15LL) && d.answer() == 15);
        d.set(6, 1);
        assert(d.chain(1) == make_pair(10LL, 9LL) && d.answer() == 10);  // {3, 4, 5}
    }
    for (int it = 0; it < 3000; ++it) {
        int n = (int)rnd(1, it < 1500 ? 10 : 60), shape = (int)rnd(0, 4);
        vector<int> par(n + 1, 0), lab(n + 1);
        for (int i = 1; i <= n; ++i) lab[i] = i;
        shuffle(lab.begin() + 2, lab.end(), rng);  // vertex 1 stays the root
        int c = 1;
        while (c * c < n) ++c;
        vector<vector<int>> adj(n + 1);
        for (int i = 2; i <= n; ++i) {
            int p = shape == 0 ? (int)rnd(1, i - 1) : shape == 1 ? i - 1 : shape == 2 ? 1 : shape == 3 ? i / 2 : ((i - 2) % c == 0 ? 1 : i - 1);
            adj[lab[i]].push_back(lab[p]);
            adj[lab[p]].push_back(lab[i]);
        }
        long long W = rng() % 3 == 0 ? 1000000000 : 100;
        vector<long long> w(n + 1, 0);
        for (int i = 1; i <= n; ++i) w[i] = rnd(-W, W);
        DynamicDP d(adj, w);
        assert(d.answer() == brute(n, adj, w));
        if (n <= 10) assert(d.answer() == exhaustive(n, adj, w));
        for (int q = 0; q < 30; ++q) {
            int v = (int)rnd(1, n);
            w[v] = rnd(-W, W);
            d.set(v, w[v]);
            assert(d.answer() == brute(n, adj, w));
        }
    }
    cout << "dynamic-dp-hld: all tests passed\n";
}
