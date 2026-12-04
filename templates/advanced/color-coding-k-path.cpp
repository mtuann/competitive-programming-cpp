// Template: color coding (Alon, Yuster, Zwick) for a simple path with exactly k vertices
// Signal: "find / decide a simple path (or a cycle, a tree, any pattern) with k vertices" where k is tiny (k <= 10
//         or so) but n is large: a mask over all n vertices is impossible, a mask over k COLORS is not.
// Assumes: undirected graph, vertices 1..n, adj[v] lists the neighbors (repeated edges are harmless); 1 <= k;
//          colors 0..k-1, bit c of a mask = color c used.
// Exposes: colorful_path(n, adj, k, color) -> a path v_1..v_k whose k colors are distinct (empty if none): exact
//          for the given coloring. k_path(n, adj, k, trials, seed) -> a simple path with k vertices or empty, using
//          `trials` random colorings; a returned path is always correct, an empty answer is wrong with
//          probability <= (1 - k!/k^k)^trials <= exp(-trials / e^k).
// Complexity: one coloring O(2^k (n + m)) time and O(2^k n) memory; e^k ln(1/delta) colorings for error delta.
// Main trap: a DP over "number of vertices so far" instead of the SET of colors finds walks, not paths; too few
//            trials (k trials, or a constant) give a wrong "no" with high probability.
// Demo input: n m k, then m lines "u v". Demo output: k vertices of a simple path, or -1.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parameterized-algorithms/

#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

using namespace std;

// f[mask][v] = the vertex before v on some path that ends at v and uses exactly the colors in mask (one vertex of
// each), -1 for a path of one vertex, -2 if there is no such path. Masks only grow along an edge, so increasing
// numeric order is a valid DP order.
vector<int> colorful_path(int n, const vector<vector<int>>& adj, int k, const vector<int>& color) {
    const int full = (1 << k) - 1;
    vector<vector<int>> f(1 << k, vector<int>(n + 1, -2));
    for (int v = 1; v <= n; ++v) f[1 << color[v]][v] = -1;
    for (int mask = 1; mask <= full; ++mask)
        for (int v = 1; v <= n; ++v) {
            if (f[mask][v] == -2) continue;
            if (mask == full) {                       // k distinct colors, so k distinct vertices: walk back
                vector<int> path;
                for (int m = mask, x = v; x != -1;) {
                    path.push_back(x);
                    int prev = f[m][x];
                    m ^= 1 << color[x], x = prev;
                }
                return path;
            }
            for (int w : adj[v])
                if (!(mask >> color[w] & 1) && f[mask | 1 << color[w]][w] == -2) f[mask | 1 << color[w]][w] = v;
        }
    return {};
}

// Repeat with independent uniform colorings. A fixed k-vertex path becomes colorful with probability
// k!/k^k > e^{-k}, so e^k ln(1/delta) trials miss it with probability < delta.
vector<int> k_path(int n, const vector<vector<int>>& adj, int k, int trials, unsigned long long seed) {
    if (k > n) return {};
    mt19937_64 rng(seed);
    vector<int> color(n + 1);
    for (int t = 0; t < trials; ++t) {
        for (int v = 1; v <= n; ++v) color[v] = (int)(rng() % (unsigned long long)k);
        vector<int> p = colorful_path(n, adj, k, color);
        if (!p.empty()) return p;
    }
    return {};
}

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].push_back(v), adj[v].push_back(u);
    }
    int trials = (int)ceil(exp((double)k) * log(1e6));  // error probability below 1e-6
    vector<int> p = k_path(n, adj, k, trials, 20261203);
    if (p.empty()) puts("-1");
    for (size_t i = 0; i < p.size(); ++i) printf("%d%c", p[i], i + 1 == p.size() ? '\n' : ' ');
    return 0;
}
