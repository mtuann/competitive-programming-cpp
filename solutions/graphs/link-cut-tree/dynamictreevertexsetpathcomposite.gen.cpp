// Test generator for Library Checker "Dynamic Tree Vertex Set Path Composite" (1 <= N, Q <= 2*10^5, functions
// f_i(x) = a_i x + b_i with 1 <= a_i < 998244353, 0 <= b_i < 998244353; vertices 0-based; "0 u v w x" removes the
// existing edge (u, v) and adds (w, x) so that the graph stays a tree; "1 p c d" sets f_p = c x + d;
// "2 u v x" asks f_v(...f_u(x)) along the path from u to v).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N Q", N lines "a b", N - 1 edges, Q queries.
//   small  1 <= N <= 8, 1 <= Q <= 12, coefficients up to 9 (and sometimes near the modulus)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2*10^5, shape by seed % 4: 0 a random tree, random queries (a third of them edge moves);
//          1 a path, queries alternating (0, N - 1) and (N - 1, 0) (Library Checker issue 1216);
//          2 a path, sweeping queries (k, N - 1 - k) with edge moves that re-hang a vertex on an ancestor;
//          3 a star around vertex 0 with leaf-to-leaf queries and leaves moved to other leaves
// Edge cases:
//   1. the first Library Checker sample
//   2. the second Library Checker sample
//   3. N = 1: queries (0, 0, x), a set, again
//   4. a path of 4 with different functions: (0, 3) and (3, 0) differ (the order matters; a missing swap of
//      fwd and bwd in flip is caught here)
//   5. coefficients 998244352 (= -1) and large x: products need 64-bit arithmetic
//   6. the same pair queried after every edge move and set
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int n;
vector<int> par;  // parent in a rooted copy of the tree, -1 for the root
vector<long long> fa, fb;
vector<string> out;

int in_subtree(int x, int c, int limit) {  // 1: x is in the subtree of c, 0: it is not, -1: unknown (walk too long)
    for (int k = 0; x != -1; x = par[x], ++k) {
        if (x == c) return 1;
        if (k > limit) return -1;
    }
    return 0;
}

void reroot_subtree(int w, int c) {  // w in the subtree of c: make w the top of that subtree
    int prev = -1, x = w;
    while (true) {
        int nx = par[x];
        par[x] = prev;
        if (x == c) break;
        prev = x, x = nx;
    }
}

// remove (c, par c), add (w, x) with w in c's subtree and x outside it; small walks when `limit` is small
bool move_edge(int c, int limit) {
    if (par[c] == -1) return false;
    int p = par[c];
    int w = c, y = (int)rnd(0, n - 1);
    if (in_subtree(y, c, limit) == 1 && rnd(0, 1)) w = y;
    int x = -1;
    for (int t = 0; t < 4 && x == -1; ++t) {
        int z = (int)rnd(0, n - 1);
        if (in_subtree(z, c, limit) == 0) x = z;
    }
    if (x == -1) {  // a proper ancestor of p, or p itself
        x = p;
        for (int k = (int)rnd(0, 3); k > 0 && par[x] != -1; --k) x = par[x];
    }
    char buf[80];
    if (rnd(0, 1)) snprintf(buf, sizeof buf, "0 %d %d %d %d", c, p, w, x);
    else snprintf(buf, sizeof buf, "0 %d %d %d %d", p, c, x, w);
    out.push_back(buf);
    par[c] = -1;
    if (w != c) reroot_subtree(w, c);
    par[w] = x;
    return true;
}

void query(int u, int v);
void query(int u, int v, long long x) {
    char buf[60];
    snprintf(buf, sizeof buf, "2 %d %d %lld", u, v, x);
    out.push_back(buf);
}
long long amax = 9;
long long coef(bool nonzero) {
    if (amax > 9 || rnd(0, 7)) return rnd(nonzero ? 1 : 0, amax);
    return 998244353 - rnd(1, 3);  // near the modulus, also in small tests
}
void add(int p, long long unused) {
    (void)unused;
    char buf[80];
    snprintf(buf, sizeof buf, "1 %d %lld %lld", p, coef(true), coef(false));
    out.push_back(buf);
}

void print(const vector<pair<int, int>>& edges) {
    printf("%d %d\n", n, (int)out.size());
    for (int i = 0; i < n; ++i) printf("%lld %lld\n", fa[i], fb[i]);
    for (auto [u, v] : edges) printf("%d %d\n", u, v);
    for (auto& s : out) printf("%s\n", s.c_str());
}

vector<pair<int, int>> edges_of_par() {
    vector<pair<int, int>> e;
    for (int v = 0; v < n; ++v)
        if (par[v] != -1) e.push_back(rnd(0, 1) ? make_pair(v, par[v]) : make_pair(par[v], v));
    shuffle(e.begin(), e.end(), rng);
    return e;
}

void literal(int n_, vector<pair<long long, long long>> fs, vector<pair<int, int>> edges, vector<string> qs) {
    n = n_, out = qs;
    fa.clear(), fb.clear();
    for (auto [x, y] : fs) fa.push_back(x), fb.push_back(y);
    print(edges);
}

void query(int u, int v) { query(u, v, rnd(0, amax == 9 ? 9 : 998244352)); }

bool edge(int k) {
    const long long M1 = 998244352;
    switch (k) {
        case 1:
            literal(5, {{1, 2}, {3, 4}, {5, 6}, {7, 8}, {9, 10}}, {{0, 1}, {1, 2}, {2, 3}, {1, 4}},
                    {"2 0 3 10", "1 1 100000 0", "2 3 4 11", "0 1 2 2 0", "2 3 4 12", "0 2 3 3 1", "2 2 3 13"});
            break;
        case 2:
            literal(7, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 7}, {7, 8}}, {{0, 1}, {1, 2}, {0, 3}, {3, 4}, {0, 5}, {5, 6}},
                    {"2 2 4 1", "2 4 6 1", "2 6 2 1", "0 0 5 3 5", "2 2 4 1", "2 4 6 1", "2 6 2 1"});
            break;
        case 3: literal(1, {{3, 4}}, {}, {"2 0 0 5", "1 0 2 1", "2 0 0 5"}); break;
        case 4:
            literal(4, {{2, 1}, {3, 0}, {1, 5}, {4, 2}}, {{0, 1}, {1, 2}, {2, 3}},
                    {"2 0 3 1", "2 3 0 1", "2 1 2 0", "2 2 1 0", "0 1 2 2 0", "2 3 1 1", "2 1 3 1"});
            break;
        case 5:
            literal(3, {{M1, M1}, {M1, 1}, {M1 - 1, M1}}, {{0, 1}, {1, 2}},
                    {"2 0 2 998244352", "2 2 0 998244352", "1 1 998244351 998244352", "2 0 2 123456789"});
            break;
        case 6:
            literal(5, {{2, 3}, {5, 1}, {1, 4}, {3, 3}, {7, 0}}, {{0, 1}, {1, 2}, {2, 3}, {3, 4}},
                    {"2 0 4 1", "0 2 3 3 0", "2 0 4 1", "1 3 2 2", "2 0 4 1", "0 3 4 4 1", "2 0 4 1", "2 4 0 1"});
            break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int q, shape = (int)(seed % 4);
    if (mode != "max") n = (int)rnd(1, 8), q = (int)rnd(1, 12);
    else n = q = 200000;
    amax = mode == "max" ? 998244352 : 9;
    fa.assign(n, 0), fb.assign(n, 0);
    for (int i = 0; i < n; ++i) fa[i] = coef(true), fb[i] = coef(false);
    par.assign(n, -1);
    for (int v = 1; v < n; ++v) {
        if (mode != "max" || shape == 0) par[v] = (int)rnd(0, v - 1);
        else if (shape == 3) par[v] = 0;
        else par[v] = v - 1;
    }
    vector<pair<int, int>> edges = edges_of_par();
    int limit = mode == "max" ? 40 : n + 1;
    for (int it = 0; (int)out.size() < q; ++it) {
        int r = (int)rnd(0, 8);
        if (mode != "max" || shape == 0 || shape == 3) {
            if (r < 3 && n > 1) {
                int c = (int)rnd(1, n - 1);
                if (shape == 3 && mode == "max") c = (int)rnd(1, n - 1);
                if (!move_edge(c, limit)) query(0, 0);
            } else if (r < 5) add((int)rnd(0, n - 1), rnd(0, amax));
            else query((int)rnd(0, n - 1), (int)rnd(0, n - 1));
        } else if (shape == 1) {
            if (r < 8) it % 2 ? query(0, n - 1) : query(n - 1, 0);
            else add((int)rnd(0, n - 1), rnd(0, amax));
        } else {
            int k = it % n;
            if (r < 5) query(k, n - 1 - k);
            else if (r < 7 && k >= 2) {  // re-hang k on a proper ancestor of its parent
                int p = par[k], x = p;
                for (int s = (int)rnd(1, 3); s > 0 && par[x] != -1; --s) x = par[x];
                if (x == p) continue;
                char buf[80];
                snprintf(buf, sizeof buf, "0 %d %d %d %d", p, k, k, x);
                out.push_back(buf);
                par[k] = x;
            } else add(k, rnd(0, amax));
        }
    }
    out.resize(q);
    print(edges);
    return 0;
}
