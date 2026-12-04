// Stress test: matrix-tree theorem and the two determinants.
// Claims checked: (1) det_mod_prime and det_mod_any equal the Leibniz formula (exact, then reduced) on random
// matrices, for primes, prime powers, composite moduli and m = 1; (2) MatrixTree.count equals a brute force that
// enumerates every edge subset of a random multigraph with self-loops (undirected trees, out-arborescences and
// in-arborescences, every root, weighted, modulo a prime and modulo composite m); (3) known values: Cayley n^(n-2),
// the Petersen graph 2000, the two samples of Luogu P6178 (144 and 72), a disconnected graph 0, n = 1 gives 1;
// (4) in an Eulerian digraph the out- and in-arborescence counts agree at every root (the BEST theorem needs this);
// (5) n = 500 modulo a prime and n = 300 modulo 1e9 run fast.
#define main template_demo_main
#include "matrix-tree.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <chrono>
#include <numeric>
#include <random>

static mt19937_64 rng(6178);
static long long rnd(long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static long long leibniz(const Mat &a, long long m) {  // exact determinant (small k, small entries), then mod m
    int k = static_cast<int>(a.size());
    vector<int> perm(k);
    iota(perm.begin(), perm.end(), 0);
    __int128 total = 0;
    do {
        __int128 term = 1;
        for (int i = 0; i < k; ++i) term *= a[i][perm[i]];
        int inv = 0;
        for (int i = 0; i < k; ++i)
            for (int j = i + 1; j < k; ++j) inv += perm[i] > perm[j];
        total += (inv & 1) ? -term : term;
    } while (next_permutation(perm.begin(), perm.end()));
    long long r = static_cast<long long>(total % m);
    return (r + m) % m;
}

struct E {
    int u, v;
    long long w;
};

// Brute force: every subset of n - 1 edges, checked directly.
static long long brute(int n, const vector<E> &es, MatrixTree::Kind kind, int root, long long mod) {
    int m = static_cast<int>(es.size());
    long long total = 0;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        bool ok = true;
        vector<int> par(n + 1, 0), cnt(n + 1, 0);
        for (int i = 0; i < m && ok; ++i) {
            if (!(mask >> i & 1)) continue;
            if (es[i].u == es[i].v) ok = false;  // a self-loop is never in a tree
            else if (kind == MatrixTree::OUT_TREE) ++cnt[es[i].v], par[es[i].v] = es[i].u;
            else if (kind == MatrixTree::IN_TREE) ++cnt[es[i].u], par[es[i].u] = es[i].v;
        }
        if (!ok) continue;
        if (kind == MatrixTree::UNDIRECTED) {
            vector<int> dsu(n + 1);
            iota(dsu.begin(), dsu.end(), 0);
            auto find = [&](int x) {
                while (dsu[x] != x) x = dsu[x] = dsu[dsu[x]];
                return x;
            };
            for (int i = 0; i < m && ok; ++i)
                if (mask >> i & 1) {
                    int a = find(es[i].u), b = find(es[i].v);
                    if (a == b) ok = false;
                    else dsu[a] = b;
                }
        } else {
            for (int v = 1; v <= n && ok; ++v) ok = (v == root) ? cnt[v] == 0 : cnt[v] == 1;
            for (int v = 1; v <= n && ok; ++v) {  // every vertex reaches the root along parents
                int x = v, steps = 0;
                while (x != root && steps <= n) x = par[x], ++steps;
                ok = x == root;
            }
        }
        if (!ok) continue;
        long long prod = 1 % mod;
        for (int i = 0; i < m; ++i)
            if (mask >> i & 1) prod = prod * (es[i].w % mod) % mod;
        total = (total + prod) % mod;
    }
    return total;
}

static long long run(int n, const vector<E> &es, MatrixTree::Kind kind, int root, long long mod, bool prime) {
    MatrixTree mt(n, kind, mod);
    for (auto &e : es) mt.add_edge(e.u, e.v, e.w);
    return mt.count(root, prime);
}

int main() {
    const long long P = 1000000007LL;
    const vector<long long> primes = {2, 3, 7, 998244353LL, P, 2147483647LL};
    const vector<long long> anym = {1, 4, 6, 12, 27, 1000000000LL, 1LL << 30, 2147483646LL};

    // (1) determinants vs Leibniz
    for (int it = 0; it < 3000; ++it) {
        int k = static_cast<int>(rnd(0, 6));
        long long m = (it & 1) ? primes[rnd(0, primes.size() - 1)] : anym[rnd(0, anym.size() - 1)];
        long long range = rnd(0, 2) == 0 ? 2 : 50;
        Mat raw(k, vector<long long>(k));
        for (auto &row : raw)
            for (auto &x : row) x = rnd(0, range);
        if (k >= 2 && rnd(0, 3) == 0) raw[k - 1] = raw[0];  // singular on purpose
        Mat a = raw;
        for (auto &row : a)
            for (auto &x : row) x %= m;
        long long want = leibniz(raw, m);
        assert(det_mod_any(a, m) == want);
        if (find(primes.begin(), primes.end(), m) != primes.end()) assert(det_mod_prime(a, m) == want);
    }

    // (2) counts vs brute force on random multigraphs
    for (int it = 0; it < 2500; ++it) {
        int n = static_cast<int>(rnd(1, 6));
        int m = static_cast<int>(rnd(0, 11));
        vector<E> es(m);
        for (auto &e : es) e = {static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), rnd(0, 3) == 0 ? rnd(1, 1000000000LL) : rnd(1, 3)};
        auto kind = static_cast<MatrixTree::Kind>(it % 3);
        int root = static_cast<int>(rnd(1, n));
        long long p = primes[rnd(0, primes.size() - 1)];
        assert(run(n, es, kind, root, p, true) == brute(n, es, kind, root, p));
        long long m2 = anym[rnd(0, anym.size() - 1)];
        assert(run(n, es, kind, root, m2, false) == brute(n, es, kind, root, m2));
    }

    // (3) known values
    for (int n = 1; n <= 9; ++n) {
        vector<E> es, arcs;
        for (int u = 1; u <= n; ++u)
            for (int v = u + 1; v <= n; ++v) es.push_back({u, v, 1}), arcs.push_back({u, v, 1}), arcs.push_back({v, u, 1});
        long long cayley = n == 1 ? 1 : mt_pow(n, n - 2, P);
        assert(run(n, es, MatrixTree::UNDIRECTED, 1, P, true) == cayley);
        assert(run(n, arcs, MatrixTree::OUT_TREE, n, P, true) == cayley);
        assert(run(n, es, MatrixTree::UNDIRECTED, 1, 1000000000LL, false) == cayley % 1000000000LL);
    }
    {
        vector<E> pet;
        for (int i = 0; i < 5; ++i) pet.push_back({i + 1, (i + 1) % 5 + 1, 1}), pet.push_back({i + 1, i + 6, 1}), pet.push_back({i + 6, (i + 2) % 5 + 6, 1});
        assert(run(10, pet, MatrixTree::UNDIRECTED, 3, P, true) == 2000);
        vector<E> s1 = {{2, 3, 1}, {1, 2, 3}, {4, 5, 1}, {4, 2, 2}, {3, 5, 2}, {3, 4, 3}, {3, 4, 1}, {3, 3, 5}};
        assert(run(5, s1, MatrixTree::UNDIRECTED, 1, P, true) == 144);
        vector<E> s2 = {{1, 2, 3}, {3, 2, 1}, {1, 3, 1}, {2, 4, 2}, {3, 5, 1}, {4, 3, 4}, {3, 5, 1}, {5, 4, 1}, {4, 4, 6}};
        assert(run(5, s2, MatrixTree::OUT_TREE, 1, P, true) == 72);
        vector<E> split = {{1, 2, 1}, {3, 4, 1}};
        assert(run(4, split, MatrixTree::UNDIRECTED, 1, P, true) == 0);
        assert(run(1, {}, MatrixTree::OUT_TREE, 1, P, true) == 1);
    }

    // (4) Eulerian digraphs: out-trees at r == in-trees at r (Eulerian => the two Laplacians are transposes)
    for (int it = 0; it < 300; ++it) {
        int n = static_cast<int>(rnd(1, 7));
        vector<E> arcs;
        for (int c = 0; c < 4; ++c) {  // a union of closed walks is Eulerian
            int len = static_cast<int>(rnd(1, 5)), start = static_cast<int>(rnd(1, n)), cur = start;
            for (int s = 1; s < len; ++s) {
                int nx = static_cast<int>(rnd(1, n));
                arcs.push_back({cur, nx, 1});
                cur = nx;
            }
            arcs.push_back({cur, start, 1});
        }
        for (int r = 1; r <= n; ++r) assert(run(n, arcs, MatrixTree::OUT_TREE, r, P, true) == run(n, arcs, MatrixTree::IN_TREE, r, P, true));
    }

    // (5) speed
    auto t0 = chrono::steady_clock::now();
    {
        MatrixTree big(500, MatrixTree::UNDIRECTED, P);
        for (int u = 1; u <= 500; ++u)
            for (int v = u + 1; v <= 500; ++v)
                if (rng() & 1) big.add_edge(u, v, rnd(1, 1000000000LL));
        big.count(1, true);
        MatrixTree any(300, MatrixTree::UNDIRECTED, 1000000000LL);
        for (int u = 1; u <= 300; ++u)
            for (int v = u + 1; v <= 300; ++v)
                if (rng() & 1) any.add_edge(u, v, rnd(1, 1000000000LL));
        any.count(1, false);
    }
    double sec = chrono::duration<double>(chrono::steady_clock::now() - t0).count();
    cerr << "big cases: " << sec << " s\n";
    cout << "matrix-tree: all tests passed\n";
    return 0;
}
