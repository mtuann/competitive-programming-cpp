// Template: maximal cliques of a graph closed under "two common neighbors => adjacent" (CEOI 2026 Flower Cutting)
// Signal: the statement guarantees a closure rule ("if a and b are both connected with c and d, then a and b are
//         connected"); then every edge lies in exactly ONE maximal clique, {a, b} plus the common neighbors of a and
//         b, and the cliques can be listed in polynomial time, unlike Bron-Kerbosch on an arbitrary graph.
// Assumes: a simple undirected graph on vertices 1..n (n <= MAXN - 1), edges read directly from a 1-based input,
//          closed under the rule above (CEOI 2026 Flower Cutting guarantees it; nothing is checked here).
// Exposes: closed_graph_cliques(n, edges) -> the maximal cliques with at least 2 vertices, each a sorted vertex list,
//          in the order of their first edge; isolated vertices are not listed.
//          regrow_min_edges(c): the fewest edges of K_c whose closure is K_c (official formula, brute-forced here for
//          c <= 7); flower_cutting(n, edges): the answer of the task, sum over cliques of C(c, 2) - regrow_min_edges(c).
// Complexity: O(m + q * n) time for q cliques (q <= m: cliques share no edge), 2 * n * MAXN bits of bitsets.
// Main trap: on a graph WITHOUT the closure guarantee the common neighbors of an edge need not form a clique; the
//            scan then reports non-cliques (use bron-kerbosch.cpp there).
// Demo input: n m, then m edges "a b" (the task's input). Demo output: the task's answer.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/exact-exponential-algorithms/
//   Task: https://oj.uz/problem/view/CEOI26_flowers

#include <bitset>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

constexpr int MAXN = 1024;  // vertices 1..MAXN-1

vector<vector<int>> closed_graph_cliques(int n, const vector<pair<int, int>> &edges) {
    vector<bitset<MAXN>> adj(n + 1), covered(n + 1);
    for (auto [a, b] : edges) adj[a][b] = adj[b][a] = 1;
    vector<vector<int>> out;
    for (auto [a, b] : edges) {
        if (covered[a][b]) continue;  // already inside a listed clique
        bitset<MAXN> s = adj[a] & adj[b];
        s[a] = s[b] = 1;              // {a, b} plus the common neighbors: the only maximal clique through ab
        vector<int> clique;
        for (int v = 1; v <= n; ++v)
            if (s[v]) clique.push_back(v);
        for (int u : clique)
            for (int v : clique) covered[u][v] = 1;  // O(c^2) per clique: O(m) in total
        out.push_back(clique);
    }
    return out;
}

long long regrow_min_edges(long long c) { return c % 2 == 0 ? 3 * c / 2 - 2 : 3 * (c - 1) / 2; }

long long flower_cutting(int n, const vector<pair<int, int>> &edges) {
    long long cut = 0;
    for (auto &q : closed_graph_cliques(n, edges)) {
        long long c = static_cast<long long>(q.size());
        cut += c * (c - 1) / 2 - regrow_min_edges(c);
    }
    return cut;
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<pair<int, int>> edges(m);
    for (auto &[a, b] : edges)
        if (scanf("%d %d", &a, &b) != 2) return 0;
    printf("%lld\n", flower_cutting(n, edges));
    return 0;
}
