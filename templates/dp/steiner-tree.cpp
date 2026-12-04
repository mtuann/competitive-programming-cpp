// Template: minimum Steiner tree by DP over terminal subsets (Dreyfus-Wagner order, Dijkstra relaxation)
// Signal: "connect k special vertices with the cheapest set of edges (other vertices may be used)" where k is
//         tiny (k <= 10 or so) and n, m are moderate: 3^k n + 2^k m log m must fit.
// Assumes: undirected graph, vertices 1..n, weights >= 0 (repeated edges and self-loops are harmless);
//          terminals given as a list (bit i of a mask = terminals[i]); terminals may repeat.
// Exposes: SteinerTree st(n); st.add_edge(u, v, w); st.solve(terminals) -> the minimum cost (INF if the
//          terminals are not connected); st.dp[S][v] = cheapest connected subgraph containing the terminals of
//          S and the vertex v; st.tree_edges() -> the edges (u, v) of one optimal tree, sorted, no repeats.
// Complexity: O(3^k n + 2^k m log m) time, O(2^k n) memory (three tables of 2^k (n + 1) entries).
// Main trap: the merge step alone (no Dijkstra) never moves a partial tree away from the terminals, and
//            Dijkstra alone (no merge) only builds paths: both steps are needed for every mask, merge first.
// Demo input: Luogu P6192: n m k, m lines "u v w", then the k terminals. Demo output: the minimum cost.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/steiner-tree-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/steiner-tree-dp/minsteinertree/

#include <algorithm>
#include <climits>
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct SteinerTree {
    static constexpr long long INF = LLONG_MAX / 4;
    int n, k = 0, root = 0;
    vector<vector<pair<int, long long>>> adj;
    vector<vector<long long>> dp;
    vector<vector<int>> split, from;  // how dp[S][v] was reached: a merge (split T) or an edge from a vertex

    explicit SteinerTree(int n) : n(n), adj(n + 1) {}
    void add_edge(int u, int v, long long w) { adj[u].push_back({v, w}), adj[v].push_back({u, w}); }

    long long solve(const vector<int>& term) {
        k = (int)term.size();
        const int full = (1 << k) - 1;
        dp.assign(1 << k, vector<long long>(n + 1, INF));
        split.assign(1 << k, vector<int>(n + 1, 0));
        from.assign(1 << k, vector<int>(n + 1, 0));
        for (int i = 0; i < k; ++i) dp[1 << i][term[i]] = 0;
        for (int S = 1; S <= full; ++S) {
            vector<long long>& d = dp[S];
            const int low = S & -S;
            for (int T = (S - 1) & S; T > 0; T = (T - 1) & S) {  // merge: two parts meet at v
                if (!(T & low)) continue;                          // each unordered split once
                const vector<long long>&a = dp[T], &b = dp[S ^ T];
                for (int v = 1; v <= n; ++v)
                    if (a[v] + b[v] < d[v]) d[v] = a[v] + b[v], split[S][v] = T;
            }
            priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
            for (int v = 1; v <= n; ++v)
                if (d[v] < INF) pq.push({d[v], v});
            while (!pq.empty()) {                                  // move: grow a path from v to w
                auto [dv, v] = pq.top();
                pq.pop();
                if (dv != d[v]) continue;
                for (auto [w, c] : adj[v])
                    if (dv + c < d[w]) d[w] = dv + c, from[S][w] = v, split[S][w] = 0, pq.push({d[w], w});
            }
        }
        if (k == 0) return 0;
        root = 1;
        for (int v = 1; v <= n; ++v)
            if (dp[full][v] < dp[full][root]) root = v;
        return dp[full][root];
    }

    // Edges of one optimal tree for the last solve (empty if k <= 1 or the terminals are not connected).
    vector<pair<int, int>> tree_edges() {
        vector<pair<int, int>> out;
        if (k == 0 || dp[(1 << k) - 1][root] >= INF) return out;
        function<void(int, int)> walk = [&](int S, int v) {
            if (from[S][v]) out.push_back({min(v, from[S][v]), max(v, from[S][v])}), walk(S, from[S][v]);
            else if (split[S][v]) walk(split[S][v], v), walk(S ^ split[S][v], v);
        };
        walk((1 << k) - 1, root);
        sort(out.begin(), out.end());
        out.erase(unique(out.begin(), out.end()), out.end());
        return out;
    }
};

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    SteinerTree st(n);
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        scanf("%d %d %d", &u, &v, &w);
        st.add_edge(u, v, w);
    }
    vector<int> term(k);
    for (int& t : term) scanf("%d", &t);
    printf("%lld\n", st.solve(term));
    return 0;
}
