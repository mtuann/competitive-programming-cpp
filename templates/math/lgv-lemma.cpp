// Template: Lindstrom-Gessel-Viennot lemma: count k-tuples of vertex-disjoint paths in a DAG as one k x k determinant.
// Signal: "k walkers / turtles / pieces move monotonically and their paths may not share a vertex", "number of
//         non-intersecting lattice paths"; sources and sinks ordered so that disjoint paths can only join a_i to b_i.
// Assumes: DAG on vertices 1..n (any numbering; a topological order is computed); arc weights taken modulo the
//          prime p (weight 1 = plain counting); src and dst have the same size k >= 0 (0-based vectors of vertices).
// Exposes: long long lgv_dag(n, arcs, src, dst, p), arcs = {u, v, w} meaning u -> v with weight w.
//          Returns det(e) with e[i][j] = weighted number of paths src[i] -> dst[j] (mod p) = the SIGNED sum over
//          vertex-disjoint path systems, sign = sign of the permutation i -> sigma(i) they realize.
// Complexity: O(k (n + m)) for the path counts, O(k^3) for the determinant; O(n + m + k^2) memory.
// Main trap: the determinant is the plain count only when every vertex-disjoint system joins src[i] to dst[i]
//            (the identity permutation); otherwise other permutations add or subtract (non-planar graphs, sources
//            or sinks in the wrong order).
// Demo input: n m k, then m lines "u v w", then k sources, then k sinks. Demo output: det(e) mod 998244353.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/matrix-tree-lgv/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/matrix-tree-lgv/p6657/

#include <iostream>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

using Mat = vector<vector<long long>>;

long long lgv_pow(long long a, long long e, long long mod) {
    long long r = 1 % mod;
    for (a %= mod; e > 0; e >>= 1, a = a * a % mod)
        if (e & 1) r = r * a % mod;
    return r;
}

long long lgv_det(Mat a, long long p) {  // determinant modulo a prime, O(k^3)
    int k = static_cast<int>(a.size());
    long long det = 1 % p;
    for (int c = 0; c < k; ++c) {
        int piv = c;
        while (piv < k && a[piv][c] == 0) ++piv;
        if (piv == k) return 0;
        if (piv != c) swap(a[piv], a[c]), det = (p - det) % p;
        det = det * a[c][c] % p;
        long long inv = lgv_pow(a[c][c], p - 2, p);
        for (int r = c + 1; r < k; ++r) {
            long long f = a[r][c] * inv % p;
            for (int j = c; j < k && f; ++j) a[r][j] = ((a[r][j] - f * a[c][j]) % p + p) % p;
        }
    }
    return det;
}

long long lgv_dag(int n, const vector<tuple<int, int, long long>> &arcs, const vector<int> &src, const vector<int> &dst, long long p) {
    vector<vector<pair<int, long long>>> out(n + 1);
    vector<int> indeg(n + 1, 0), order;
    for (auto [u, v, w] : arcs) out[u].push_back({v, (w % p + p) % p}), ++indeg[v];
    for (int v = 1; v <= n; ++v)
        if (indeg[v] == 0) order.push_back(v);
    for (size_t i = 0; i < order.size(); ++i)  // Kahn: order becomes a topological order
        for (auto [v, w] : out[order[i]])
            if (--indeg[v] == 0) order.push_back(v);
    int k = static_cast<int>(src.size());
    Mat e(k, vector<long long>(k, 0));
    vector<long long> ways(n + 1);
    for (int i = 0; i < k; ++i) {
        fill(ways.begin(), ways.end(), 0);
        ways[src[i]] = 1 % p;  // the empty path src[i] -> src[i]
        for (int u : order)
            if (ways[u])
                for (auto [v, w] : out[u]) ways[v] = (ways[v] + ways[u] * w) % p;
        for (int j = 0; j < k; ++j) e[i][j] = ways[dst[j]];
    }
    return lgv_det(e, p);
}

int main() {
    int n, m, k;
    if (!(cin >> n >> m >> k)) return 0;
    vector<tuple<int, int, long long>> arcs(m);
    for (auto &[u, v, w] : arcs) cin >> u >> v >> w;
    vector<int> src(k), dst(k);
    for (int &x : src) cin >> x;
    for (int &x : dst) cin >> x;
    cout << lgv_dag(n, arcs, src, dst, 998244353LL) << '\n';
    return 0;
}
