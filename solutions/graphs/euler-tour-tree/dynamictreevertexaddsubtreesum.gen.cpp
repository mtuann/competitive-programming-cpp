// Test generator for Library Checker "Dynamic Tree Vertex Add Subtree Sum" (1 <= N, Q <= 2*10^5,
// 0 <= a_i, x <= 10^9, vertices 0-based; "0 u v w x" removes the existing edge (u, v) and adds (w, x) so that the
// graph stays a tree; "2 v p" asks the sum over the subtree of v when p is its parent, (v, p) an edge).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N Q", the values, N - 1 edges, Q queries.
//   small  1 <= N <= 8, 1 <= Q <= 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2*10^5, shape by seed % 4: 0 a random tree, random queries (a third of them edge moves);
//          1 a path, queries on edges (k, k + 1) sweeping in both directions (every side size from 1 to N - 1);
//          2 a path with moves that re-hang a vertex on an ancestor (long tours cut and spliced) and queries;
//          3 a star around vertex 0, queries (0, leaf) (the side of the center: the whole tour but one leaf) and
//            (leaf, 0), leaves moved below other leaves
// The tree is kept as a parent array; an edge move cuts (c, parent c) and links c (or a vertex of its subtree,
// re-rooted) to a vertex outside the subtree of c.
// Edge cases:
//   1. the Library Checker sample
//   2. N = 1: adds only (there is no edge to ask about; nothing is printed)
//   3. N = 2: (0, 1) and (1, 0), the edge removed and added back reversed, again
//   4. a path of 6: every edge in both directions, then moves that turn it into a star, again
//   5. values and adds of 10^9 on a path of 8 (sums above 2^31: a 32-bit sum overflows)
//   6. a star: the center side of every edge (the arc pair wraps around the tour), a leaf moved below a leaf
//   7. all values 0 and adds of 0; the same edge removed and added again in the other order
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
vector<long long> a;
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

void query(int v, int p) {
    char buf[40];
    snprintf(buf, sizeof buf, "2 %d %d", v, p);
    out.push_back(buf);
}
void query_edge_of(int c) {  // the edge (c, par c), one of its two sides
    if (par[c] == -1) return;
    rnd(0, 1) ? query(c, par[c]) : query(par[c], c);
}
void add(int p, long long x) {
    char buf[40];
    snprintf(buf, sizeof buf, "1 %d %lld", p, x);
    out.push_back(buf);
}

void print(const vector<pair<int, int>>& edges) {
    printf("%d %d\n", n, (int)out.size());
    for (int i = 0; i < n; ++i) printf("%lld%c", a[i], i + 1 < n ? ' ' : '\n');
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

void literal(int n_, vector<long long> vals, vector<pair<int, int>> edges, vector<string> qs) {
    n = n_, a = vals, out = qs;
    print(edges);
}

bool edge(int k) {
    switch (k) {
        case 1:
            literal(5, {1, 10, 100, 1000, 10000}, {{0, 1}, {1, 2}, {2, 3}, {1, 4}},
                    {"2 1 2", "1 1 100000", "2 1 2", "0 1 2 2 0", "2 0 2", "0 2 3 3 1", "2 1 4"});
            break;
        case 2: literal(1, {5}, {}, {"1 0 7", "1 0 0"}); break;
        case 3: literal(2, {3, 4}, {{0, 1}}, {"2 0 1", "2 1 0", "0 0 1 1 0", "2 1 0", "1 1 5", "2 0 1", "2 1 0"}); break;
        case 4:
            literal(6, {1, 2, 4, 8, 16, 32}, {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 5}},
                    {"2 0 1", "2 1 0", "2 1 2", "2 2 1", "2 2 3", "2 3 2", "2 3 4", "2 4 3", "2 4 5", "2 5 4",
                     "0 4 5 5 0", "0 3 4 4 0", "0 2 3 3 0", "2 3 0", "2 0 5", "2 4 0", "1 0 64", "2 1 0", "2 0 1"});
            break;
        case 5:
            literal(8, vector<long long>(8, 1000000000), {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 7}},
                    {"2 0 1", "2 1 0", "1 3 1000000000", "1 4 1000000000", "2 7 6", "2 6 7", "0 3 4 4 0", "2 3 2",
                     "2 0 4"});
            break;
        case 6:
            literal(5, {1, 2, 4, 8, 16}, {{0, 1}, {0, 2}, {0, 3}, {0, 4}},
                    {"2 0 1", "2 0 2", "2 0 3", "2 0 4", "2 1 0", "0 0 4 4 1", "2 1 4", "2 4 1", "2 0 1", "2 1 0",
                     "1 0 100", "2 0 3"});
            break;
        case 7:
            literal(4, {0, 0, 0, 0}, {{0, 1}, {1, 2}, {2, 3}},
                    {"2 1 2", "0 1 2 2 1", "2 2 1", "1 3 0", "0 2 3 0 3", "2 3 0", "2 0 3", "2 1 0"});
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
    long long amax = mode == "max" ? 1000000000 : 20;
    a.assign(n, 0);
    for (auto& x : a) x = rnd(0, amax);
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
        if (n == 1) {
            add(0, rnd(0, amax));
        } else if (mode != "max" || shape == 0 || shape == 3) {
            if (r < 3) {
                if (!move_edge((int)rnd(1, n - 1), limit)) add(0, 0);
            } else if (r < 5) add((int)rnd(0, n - 1), rnd(0, amax));
            else {
                int c = (int)rnd(0, n - 1);
                if (par[c] == -1) c = (int)rnd(1, n - 1);  // the root has no parent edge: take another vertex
                if (par[c] == -1) for (c = 0; par[c] == -1; ++c) {}
                if (shape == 3 && mode == "max" && par[c] == 0) query(0, c);  // the center side: the wrap case
                else query_edge_of(c);
            }
        } else if (shape == 1) {
            int k = it % (n - 1);
            if (r < 8) it % 2 ? query(k, k + 1) : query(k + 1, k);
            else add((int)rnd(0, n - 1), rnd(0, amax));
        } else {
            int k = it % n;
            if (r < 5 && par[k] != -1) query_edge_of(k);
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
