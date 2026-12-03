// Template: Dilworth's theorem on a DAG / partial order: a minimum chain partition and a maximum antichain
//           (equal sizes), plus Mirsky's levels (a minimum antichain partition, one level per longest-chain vertex)
// Signal: "fewest paths that may share vertices", "fewest chains / sequences / rounds", "largest set where no
//         element reaches / contains / dominates another", "which elements can be in a largest such set".
// Assumes: a DAG on vertices 1..n (index 0 unused), adj of size n + 1, adj[u] lists v for each edge u -> v, read
//          directly from a 1-based input; the order is reachability: u < v when there is a path u -> v of
//          length >= 1. n < MAXN = 512 for the bitset closure (raise MAXN for larger n).
// Exposes: transitive_closure(adj) -> less[u][v] (bitset rows); dilworth(less) -> width, chains (each listed
//          from its smallest element), antichain (width pairwise incomparable vertices); mirsky_levels(adj) ->
//          level[v] in 1..h (h = longest chain; each level is an antichain).
// Complexity: closure O(n^3 / 64) time, n * MAXN / 8 bytes; dilworth O(n * (n + C)) time (Kuhn on the C <= n(n-1)/2
//             comparable pairs), O(n + C) memory, recursion depth <= n; mirsky_levels O(n + m).
// Main trap: the matching must run on the CLOSURE (all comparable pairs), not on the DAG edges: on the DAG edges
//            it gives vertex-disjoint paths, which can need more paths than the order has chains.
// Demo input: n m, then m edges "u v". Demo output: width, the chains (one per line), the antichain, the levels.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/path-cover-dilworth/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/path-cover-dilworth/river/

#include <bitset>
#include <iostream>
#include <queue>
#include <vector>

using namespace std;

const int MAXN = 512;

// less[u][v] = 1 when v is reachable from u by a path of length >= 1 (Warshall with bitset rows).
vector<bitset<MAXN>> transitive_closure(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;
    vector<bitset<MAXN>> less(n + 1);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) less[u][v] = 1;
    }
    for (int k = 1; k <= n; ++k) {
        for (int i = 1; i <= n; ++i) {
            if (less[i][k]) less[i] |= less[k];  // i reaches k, so i reaches everything k reaches
        }
    }
    return less;
}

struct DilworthResult {
    int width = 0;                 // maximum antichain = minimum number of chains
    vector<vector<int>> chains;    // a partition of 1..n into width chains
    vector<int> antichain;         // width pairwise incomparable vertices
};

bool augment_chain(int u, const vector<vector<int>>& cadj, vector<int>& nxt, vector<int>& prv, vector<int>& seen,
                   int stamp) {
    for (int v : cadj[u]) {
        if (seen[v] == stamp) continue;
        seen[v] = stamp;
        if (prv[v] == 0 || augment_chain(prv[v], cadj, nxt, prv, seen, stamp)) {
            nxt[u] = v;
            prv[v] = u;
            return true;
        }
    }
    return false;
}

DilworthResult dilworth(const vector<bitset<MAXN>>& less) {
    int n = static_cast<int>(less.size()) - 1;
    vector<vector<int>> cadj(n + 1);  // the comparability edges u -> v for u < v
    for (int u = 1; u <= n; ++u) {
        for (int v = 1; v <= n; ++v) {
            if (less[u][v]) cadj[u].push_back(v);
        }
    }
    // 1. Maximum matching in the split graph: left copy u -> right copy v for every u < v.
    vector<int> nxt(n + 1, 0), prv(n + 1, 0), seen(n + 1, 0);
    int matched = 0;
    for (int u = 1; u <= n; ++u) matched += augment_chain(u, cadj, nxt, prv, seen, u);

    DilworthResult r;
    r.width = n - matched;
    for (int s = 1; s <= n; ++s) {
        if (prv[s] != 0) continue;
        vector<int> chain;
        for (int v = s; v != 0; v = nxt[v]) chain.push_back(v);
        r.chains.push_back(chain);
    }

    // 2. Koenig: Z = vertices reached by alternating paths from the unmatched left copies.
    vector<char> inL(n + 1, 0), inR(n + 1, 0);
    queue<int> q;
    for (int u = 1; u <= n; ++u) {
        if (nxt[u] == 0) inL[u] = 1, q.push(u);
    }
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : cadj[u]) {
            if (inR[v]) continue;
            inR[v] = 1;                                     // any edge from the left, ...
            int w = prv[v];                                 // ... then the matched edge back to the left
            if (w != 0 && !inL[w]) inL[w] = 1, q.push(w);
        }
    }
    // Minimum vertex cover = (left copies NOT in Z) + (right copies in Z); the antichain avoids both.
    for (int v = 1; v <= n; ++v) {
        if (inL[v] && !inR[v]) r.antichain.push_back(v);
    }
    return r;
}

// Mirsky: level[v] = number of vertices on the longest chain ending at v (Kahn order, longest-path DP).
vector<int> mirsky_levels(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;
    vector<int> indeg(n + 1, 0), level(n + 1, 1);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) ++indeg[v];
    }
    queue<int> q;
    for (int v = 1; v <= n; ++v) {
        if (indeg[v] == 0) q.push(v);
    }
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            level[v] = max(level[v], level[u] + 1);
            if (--indeg[v] == 0) q.push(v);
        }
    }
    return level;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    DilworthResult r = dilworth(transitive_closure(adj));
    cout << r.width << '\n';
    for (const auto& c : r.chains) {
        for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 < c.size() ? ' ' : '\n');
    }
    for (size_t i = 0; i < r.antichain.size(); ++i) cout << r.antichain[i] << (i + 1 < r.antichain.size() ? ' ' : '\n');
    vector<int> level = mirsky_levels(adj);
    for (int v = 1; v <= n; ++v) cout << level[v] << (v < n ? ' ' : '\n');
    return 0;
}
