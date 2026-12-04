// Tests for chromatic-number.cpp:
//  1. independent_subset_counts against counting every subset of S (n <= 10);
//  2. chromatic_number against a backtracking colorer on 4000 random graphs (n <= 11, densities 0..100%);
//  3. the counting identity: c_k (exact, in 64 bits) equals the number of k-tuples of independent sets whose union
//     is V, counted by brute force (n <= 5, k <= 3); c_chi is a multiple of chi!;
//  4. one-sided error: modulo a small prime the answer is never below chi, and p <= chi < n gives a false "no"
//     (the triangle plus an isolated vertex with p = 2 and p = 3);
//  5. n = 20 shapes: no edges (1), K20 (20), a perfect matching (2), the 20-cycle (2), the 19-cycle plus a vertex (3),
//     complete 4-partite (4), the Grotzsch graph plus 9 isolated vertices (4).
#define main template_demo_main
#include "chromatic-number.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 trng(20261204);

vector<u64> random_graph(int n, int pct) {
    vector<u64> adj(n, 0);
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if ((int)(trng() % 100) < pct) adj[u] |= 1ULL << v, adj[v] |= 1ULL << u;
    return adj;
}
void edge(vector<u64> &adj, int u, int v) { adj[u] |= 1ULL << v, adj[v] |= 1ULL << u; }
bool independent(const vector<u64> &adj, u64 s) {
    for (u64 c = s; c; c &= c - 1)
        if (adj[__builtin_ctzll(c)] & s) return false;
    return true;
}

// Backtracking: color vertices in order, a new color only as the next unused one.
bool color_dfs(const vector<u64> &adj, vector<int> &col, int v, int k, int used) {
    int n = (int)adj.size();
    if (v == n) return true;
    for (int c = 0; c < k && c <= used; ++c) {
        bool ok = true;
        for (int u = 0; u < v; ++u)
            if ((adj[v] >> u & 1) && col[u] == c) ok = false;
        if (!ok) continue;
        col[v] = c;
        if (color_dfs(adj, col, v + 1, k, max(used, c + 1))) return true;
    }
    return false;
}
int brute_chi(const vector<u64> &adj) {
    int n = (int)adj.size();
    vector<int> col(n, -1);
    for (int k = 1; k <= n; ++k)
        if (color_dfs(adj, col, 0, k, 0)) return k;
    return 0;
}

int main() {
    // 1. i[S].
    for (int t = 0; t < 300; ++t) {
        int n = (int)(trng() % 11);
        vector<u64> adj = random_graph(n, (int)(trng() % 101));
        vector<u64> cnt = independent_subset_counts(adj);
        for (u64 S = 0; S < (1ULL << n); ++S) {
            u64 c = 0;
            for (u64 T = S;; T = (T - 1) & S) {
                c += independent(adj, T);
                if (T == 0) break;
            }
            assert(cnt[S] == c);
        }
    }
    // 2. chromatic number vs backtracking.
    assert(chromatic_number({}) == 0);
    for (int t = 0; t < 4000; ++t) {
        int n = 1 + (int)(trng() % 11);
        vector<u64> adj = random_graph(n, (int)(trng() % 101));
        assert(chromatic_number(adj) == brute_chi(adj));
    }
    // 3. the counting identity, exactly.
    for (int t = 0; t < 300; ++t) {
        int n = 1 + (int)(trng() % 5);
        vector<u64> adj = random_graph(n, (int)(trng() % 101));
        vector<u64> cnt = independent_subset_counts(adj), ind;
        for (u64 s = 0; s < (1ULL << n); ++s)
            if (independent(adj, s)) ind.push_back(s);
        int chi = brute_chi(adj);
        for (int k = 1; k <= 3; ++k) {
            long long ck = 0;
            for (u64 S = 0; S < (1ULL << n); ++S) {
                long long pw = 1;
                for (int i = 0; i < k; ++i) pw *= (long long)cnt[S];
                ck += ((n - __builtin_popcountll(S)) & 1) ? -pw : pw;
            }
            long long tuples = 0, full = (1LL << n) - 1, m = (long long)ind.size();
            long long total = 1;
            for (int i = 0; i < k; ++i) total *= m;
            for (long long code = 0; code < total; ++code) {
                u64 uni = 0;
                for (long long c = code, i = 0; i < k; ++i, c /= m) uni |= ind[c % m];
                tuples += (long long)uni == full;
            }
            assert(ck == tuples);
            assert((ck > 0) == (k >= chi));
            if (k == chi) {
                long long f = 1;
                for (int i = 2; i <= chi; ++i) f *= i;
                assert(ck % f == 0);
            }
        }
    }
    // 4. one-sided error modulo small primes.
    for (int t = 0; t < 1000; ++t) {
        int n = 1 + (int)(trng() % 9);
        vector<u64> adj = random_graph(n, (int)(trng() % 101));
        int chi = brute_chi(adj);
        for (u64 p : {2ULL, 3ULL, 5ULL, 7ULL, 11ULL, 998244353ULL}) {
            int got = chromatic_number(adj, p);
            assert(got >= chi);
            if (p <= (u64)chi && chi < n) assert(got > chi);   // c_chi is a multiple of chi!, hence of p
        }
    }
    {
        vector<u64> tri(4, 0);
        edge(tri, 0, 1), edge(tri, 1, 2), edge(tri, 0, 2);
        assert(chromatic_number(tri) == 3 && chromatic_number(tri, 3) == 4 && chromatic_number(tri, 2) == 4);
    }
    // 5. n = 20.
    {
        vector<u64> g(20, 0);
        assert(chromatic_number(g) == 1);
        vector<u64> k20(20, 0);
        for (int u = 0; u < 20; ++u)
            for (int v = u + 1; v < 20; ++v) edge(k20, u, v);
        assert(chromatic_number(k20) == 20);
        vector<u64> mt(20, 0), cyc(20, 0), odd(20, 0), part(20, 0), gr(20, 0);
        for (int v = 0; v < 20; v += 2) edge(mt, v, v + 1);
        assert(chromatic_number(mt) == 2);
        for (int v = 0; v < 20; ++v) edge(cyc, v, (v + 1) % 20);
        assert(chromatic_number(cyc) == 2);
        for (int v = 0; v < 19; ++v) edge(odd, v, (v + 1) % 19);
        assert(chromatic_number(odd) == 3);
        for (int u = 0; u < 20; ++u)
            for (int v = u + 1; v < 20; ++v)
                if (u % 4 != v % 4) edge(part, u, v);
        assert(chromatic_number(part) == 4);
        // Grotzsch graph (Mycielski of C5): 11 vertices, triangle-free, chromatic number 4.
        for (int i = 0; i < 5; ++i) {
            edge(gr, i, (i + 1) % 5);                         // the 5-cycle 0..4
            edge(gr, 5 + i, (i + 1) % 5), edge(gr, 5 + i, (i + 4) % 5);   // shadow 5 + i copies i's neighbors
            edge(gr, 5 + i, 10);                              // apex 10
        }
        assert(chromatic_number(gr) == 4);
    }
    puts("chromatic-number: all tests passed");
    return 0;
}
