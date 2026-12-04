// Test generator for Luogu P3690 (1 <= n <= 10^5, 1 <= m <= 3*10^5, 1 <= a_i, y <= 10^9; "0 x y" only when x
// and y are connected; "1 x y" links only if not connected; "2 x y" cuts only if the edge exists).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", n values, then m operations.
//   small  1 <= n <= 8, 1 <= m <= 14, any mix (connectivity tracked here by DFS, so every "0" is legal)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 3*10^5: n - 1 links build one tree, then the rest by seed % 4:
//          0 a random tree, random mix (xor queries, sets, ignored links, cuts of non-edges, cut + relink);
//          1 a path, queries alternating (1, n) and (n, 1) with sets (every make_root reverses the whole path);
//          2 a path, sweeping queries (k, n + 1 - k) with cuts that re-hang a vertex on an ancestor (sequential
//            access); 3 a broom (a long handle and a star), queries leaf to leaf and ignored operations
// Edge cases:
//   1. the first Luogu sample
//   2. the second Luogu sample (cut of an edge that is not there, link of connected vertices)
//   3. n = 1: query (1, 1), link (1, 1) and cut (1, 1) are ignored, set, query
//   4. the path 1 - 2 - 3, query (1, 1), then cut (1, 3): ignored although after make_root(1), access(3) node 1 is
//      the left child of 3 (only its right child 2 shows that 1 - 3 is not an edge); then cut (1, 2) twice
//   5. a link of two vertices already connected through a long path is ignored (no cycle)
//   6. queries in both directions on a path after re-rooting at both ends
//   7. values 10^9, set to 10^9 and to 1 (the largest xor), the same edge cut and linked again
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op {
    int t, x, y;
};
void print(int n, const vector<long long>& a, const vector<Op>& ops) {
    printf("%d %d\n", n, (int)ops.size());
    for (int i = 1; i <= n; ++i) printf("%lld\n", a[i]);
    for (auto& o : ops) printf("%d %d %d\n", o.t, o.x, o.y);
}

bool edge(int k) {
    vector<long long> a;
    switch (k) {
        case 1: print(3, {0, 1, 2, 3}, {{1, 1, 2}, {0, 1, 2}, {0, 1, 1}}); break;
        case 2:
            print(5, {0, 114, 514, 19, 19, 810},
                  {{1, 1, 2}, {0, 1, 2}, {2, 1, 2}, {1, 1, 2}, {1, 2, 3}, {2, 1, 3}, {1, 1, 3}, {1, 4, 5}, {1, 2, 5},
                   {0, 3, 5}, {0, 3, 4}, {3, 5, 233333}, {0, 1, 5}, {0, 2, 5}});
            break;
        case 3: print(1, {0, 7}, {{0, 1, 1}, {1, 1, 1}, {2, 1, 1}, {3, 1, 5}, {0, 1, 1}}); break;
        case 4:
            print(3, {0, 1, 2, 4},
                  {{1, 1, 2}, {1, 2, 3}, {0, 1, 1}, {2, 1, 3}, {0, 1, 3}, {2, 1, 2}, {0, 2, 3}, {2, 2, 1}, {0, 3, 2}, {1, 1, 3},
                   {0, 1, 2}});
            break;
        case 5:
            print(6, {0, 1, 2, 4, 8, 16, 32},
                  {{1, 1, 2}, {1, 2, 3}, {1, 3, 4}, {1, 4, 5}, {1, 5, 6}, {1, 6, 1}, {1, 1, 4}, {0, 1, 6}, {0, 6, 1}, {2, 6, 1}, {0, 3, 6}});
            break;
        case 6:
            print(5, {0, 3, 5, 6, 9, 12},
                  {{1, 2, 1}, {1, 3, 2}, {1, 4, 3}, {1, 5, 4}, {0, 1, 5}, {0, 5, 1}, {0, 2, 4}, {0, 4, 2}, {3, 3, 1},
                   {0, 5, 1}, {0, 1, 5}, {0, 3, 3}});
            break;
        case 7:
            print(4, {0, 1000000000, 1000000000, 1000000000, 1},
                  {{1, 1, 2}, {1, 2, 3}, {1, 3, 4}, {0, 1, 4}, {3, 2, 1}, {0, 1, 4}, {2, 2, 3}, {1, 3, 2}, {0, 4, 1},
                   {3, 4, 1000000000}, {0, 4, 4}, {0, 1, 3}});
            break;
        default: return false;
    }
    return true;
}

// small: brute-force connectivity so that every "0 x y" is legal
bool connected(const vector<set<int>>& adj, int x, int y) {
    vector<int> seen(adj.size(), 0), st{x};
    seen[x] = 1;
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        for (int v : adj[u])
            if (!seen[v]) seen[v] = 1, st.push_back(v);
    }
    return seen[y];
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Op> ops;
    if (mode != "max") {
        int n = (int)rnd(1, 8), m = (int)rnd(1, 14);
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = rnd(1, 15);
        vector<set<int>> adj(n + 1);
        while ((int)ops.size() < m) {
            int t = (int)rnd(0, 3), x = (int)rnd(1, n), y = (int)rnd(1, n);
            if (t == 0 && !connected(adj, x, y)) continue;
            if (t == 1 && !connected(adj, x, y)) adj[x].insert(y), adj[y].insert(x);
            if (t == 2 && rnd(0, 1) && !adj[x].empty()) y = *adj[x].begin();
            if (t == 2) adj[x].erase(y), adj[y].erase(x);
            if (t == 3) y = (int)rnd(1, 15);
            ops.push_back({t, x, y});
        }
        print(n, a, ops);
        return 0;
    }
    int n = 100000, m = 300000, shape = (int)(seed % 4);
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) a[i] = rnd(1, 1000000000);
    // the tree as a parent array (root 1); links of the build in random order
    vector<int> par(n + 1, 0);
    int handle = n / 2;
    for (int v = 2; v <= n; ++v) {
        if (shape == 0) par[v] = (int)rnd(1, v - 1);
        else if (shape == 3) par[v] = v <= handle ? v - 1 : handle;
        else par[v] = v - 1;
    }
    vector<int> order(n - 1);
    for (int i = 0; i < n - 1; ++i) order[i] = i + 2;
    if (shape == 0 || shape == 3) shuffle(order.begin(), order.end(), rng);
    for (int v : order) ops.push_back(rnd(0, 1) ? Op{1, v, par[v]} : Op{1, par[v], v});
    auto ancestor = [&](int v, int up) {  // a proper ancestor of v, at most `up` steps above its parent
        int x = par[v];
        for (int k = (int)rnd(0, up); k > 0 && par[x]; --k) x = par[x];
        return x;
    };
    int it = 0;
    while ((int)ops.size() < m) {
        ++it;
        int r = (int)rnd(0, 9);
        if (shape == 1) {
            if (r < 8) ops.push_back(it % 2 ? Op{0, 1, n} : Op{0, n, 1});
            else ops.push_back({3, (int)rnd(1, n), (int)rnd(1, 1000000000)});
        } else if (shape == 2) {
            int k = it % n + 1;
            if (r < 6) ops.push_back({0, k, n + 1 - k});
            else if (r < 8 && k >= 3) {  // re-hang k on a proper ancestor of its parent: the tree stays one tree
                int p = par[k], q = ancestor(p, 3);
                if (!q) continue;
                ops.push_back({2, p, k}), ops.push_back({1, k, q});
                par[k] = q;
            } else ops.push_back({3, k, (int)rnd(1, 1000000000)});
        } else {
            int x = (int)rnd(1, n), y = (int)rnd(1, n);
            if (shape == 3 && r < 5) x = (int)rnd(handle + 1, n), y = (int)rnd(handle + 1, n);
            if (r < 5) ops.push_back({0, x, y});
            else if (r == 5) ops.push_back({1, x, y});  // both in the one tree: ignored
            else if (r == 6) {  // not an edge: ignored
                if (par[x] == y || par[y] == x) continue;
                ops.push_back({2, x, y});
            }
            else if (r == 7 && x != 1) {               // cut x from its parent, hang it on an ancestor
                int p = par[x], q = ancestor(p, 20);
                if (!q) continue;
                ops.push_back(rnd(0, 1) ? Op{2, x, p} : Op{2, p, x}), ops.push_back({1, x, q});
                par[x] = q;
            } else ops.push_back({3, x, (int)rnd(1, 1000000000)});
        }
    }
    ops.resize(m);
    print(n, a, ops);
    return 0;
}
