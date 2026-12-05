// Stress test for scc-period.cpp, with the SCC ids from scc-kosaraju.cpp, on random digraphs with n <= 8
// (self-loops, parallel edges, sparse and dense). Brute force by boolean matrix powers restricted to one component:
// (1) per[c] = gcd of all L <= |c| such that some vertex of c has a closed walk of length L inside c
//     (0 when there is none);
// (2) every edge inside c goes from class i to class i + 1 (mod per);
// (3) for all u, v in c and every L <= n^2 + 2n: a walk u -> v of length L exists only if
//     L = cls[v] - cls[u] (mod per), and for L >= n^2 + n it exists exactly then;
// (4) Wielandt: for a strongly connected graph with period 1, A^((n-1)^2 + 1) is all positive, and the graph
//     1 -> 2 -> ... -> n -> 1 plus n -> 2 needs exactly that power;
// (5) a cycle of 10^6 vertices plus one chord (time, no recursion).
#define main kosaraju_demo_main
#include "scc-kosaraju.cpp"
#undef main
#define main template_demo_main
#include "scc-period.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(2021);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

using Mat = vector<vector<char>>;
static Mat mul(const Mat &a, const Mat &b) {
    int n = static_cast<int>(a.size());
    Mat c(n, vector<char>(n, 0));
    for (int i = 0; i < n; ++i)
        for (int k = 0; k < n; ++k)
            if (a[i][k])
                for (int j = 0; j < n; ++j)
                    if (b[k][j]) c[i][j] = 1;
    return c;
}

static void check(int n, const vector<vector<int>> &adj) {
    SCC s = kosaraju(adj);
    Period p = scc_period(adj, s.comp, s.count);
    int maxL = n * n + 2 * n;
    for (int c = 1; c <= s.count; ++c) {
        vector<int> vs;
        for (int v = 1; v <= n; ++v)
            if (s.comp[v] == c) vs.push_back(v);
        int k = static_cast<int>(vs.size());
        Mat a(k, vector<char>(k, 0));
        for (int i = 0; i < k; ++i)
            for (int w : adj[vs[i]])
                for (int j = 0; j < k; ++j)
                    if (vs[j] == w) a[i][j] = 1;
        int d = p.per[c], g = 0;
        Mat pw = a;  // pw = A^L
        for (int L = 1; L <= maxL; ++L) {
            if (L <= k)
                for (int i = 0; i < k; ++i)
                    if (pw[i][i]) g = gcd(g, L);
            for (int i = 0; i < k; ++i)
                for (int j = 0; j < k; ++j) {
                    if (d == 0) {
                        assert(!pw[i][j]);
                        continue;
                    }
                    bool residue = ((L - p.cls[vs[j]] + p.cls[vs[i]]) % d + d) % d == 0;
                    if (pw[i][j]) assert(residue);
                    if (L >= n * n + n) assert(pw[i][j] == residue);
                }
            pw = mul(pw, a);
        }
        assert(g == d);
        for (int u : vs)
            for (int v : adj[u])
                if (s.comp[v] == c) assert(p.cls[v] == (p.cls[u] + 1) % d);
        if (s.count == 1 && d == 1) {  // Wielandt's bound
            Mat q = a;
            for (int L = 1; L < (n - 1) * (n - 1) + 1; ++L) q = mul(q, a);
            for (auto &row : q)
                for (char x : row) assert(x);
        }
    }
}

int main() {
    for (int iter = 0; iter < 3000; ++iter) {
        int n = rnd(1, 8), m = rnd(0, iter % 3 == 0 ? 3 * n : n + 3);
        vector<vector<int>> adj(n + 1);
        for (int i = 0; i < m; ++i) adj[rnd(1, n)].push_back(rnd(1, n));
        if (iter % 2 == 0)  // a Hamiltonian cycle with chords: one component, various periods
            for (int v = 1; v <= n; ++v) adj[v].push_back(v % n + 1);
        check(n, adj);
    }
    for (int n = 2; n <= 8; ++n) {  // Wielandt's graph: the exponent (n-1)^2 + 1 is reached
        vector<vector<int>> adj(n + 1);
        for (int v = 1; v <= n; ++v) adj[v].push_back(v % n + 1);
        adj[n].push_back(2);
        check(n, adj);
        Mat a(n, vector<char>(n, 0));
        for (int u = 1; u <= n; ++u)
            for (int v : adj[u]) a[u - 1][v - 1] = 1;
        Mat q = a;
        int first = 1;
        auto positive = [&](const Mat &x) {
            for (auto &row : x)
                for (char y : row)
                    if (!y) return false;
            return true;
        };
        while (!positive(q)) q = mul(q, a), ++first;
        assert(first == (n - 1) * (n - 1) + 1);
    }
    {
        int n = 1000000;
        vector<vector<int>> adj(n + 1);
        for (int v = 1; v <= n; ++v) adj[v].push_back(v % n + 1);
        adj[n].push_back(4);  // cycles of length n and n - 3: period gcd(n, n - 3) = gcd(n, 3)
        SCC s = kosaraju(adj);
        Period p = scc_period(adj, s.comp, s.count);
        assert(s.count == 1 && p.per[1] == gcd(n, 3));
    }
    puts("scc-period: all tests passed");
    return 0;
}
