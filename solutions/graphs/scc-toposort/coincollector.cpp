// Problem: Coin Collector
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1686
// Topic: SCC condensation, topological order, DP on a DAG
// Idea: inside one strongly connected component a walk can visit every room and come back, so it collects all of
// the component's coins or none. Compress the SCCs (Kosaraju), give component c the weight coins[c], build the
// condensation DAG, order it with Kahn, and take the heaviest path backwards along that order:
// best[c] = coins[c] + max(best[d]) over edges c -> d.
// Rooms are 1..n and read directly. O(n + m) time and memory; sums up to 10^5 * 10^9 need long long.

#include <algorithm>
#include <iostream>
#include <queue>
#include <vector>

using namespace std;

vector<int> topo_sort(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    vector<int> indeg(n + 1, 0);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) {
            ++indeg[v];
        }
    }

    queue<int> q;
    for (int i = 1; i <= n; ++i) {
        if (indeg[i] == 0) {
            q.push(i);
        }
    }

    vector<int> order;
    order.reserve(n);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        order.push_back(u);
        for (int v : adj[u]) {
            if (--indeg[v] == 0) {
                q.push(v);
            }
        }
    }
    return order;  // order.size() < n  <=>  a directed cycle exists
}

struct SCC {
    int count = 0;
    vector<int> comp;  // comp[v] in 1..count; edge u -> v  =>  comp[u] <= comp[v]
};
SCC kosaraju(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    vector<vector<int>> radj(n + 1);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) radj[v].push_back(u);
    }

    // Pass 1: DFS on adj with an explicit stack; order lists the vertices by finish time.
    vector<int> order, it(n + 1, 0), st;
    vector<char> seen(n + 1, 0);
    order.reserve(n);
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        seen[s] = 1;
        st.push_back(s);
        while (!st.empty()) {
            int u = st.back();
            if (it[u] < static_cast<int>(adj[u].size())) {
                int v = adj[u][it[u]++];
                if (!seen[v]) {
                    seen[v] = 1;
                    st.push_back(v);
                }
            } else {
                order.push_back(u);  // u finishes: everything reachable from u is done
                st.pop_back();
            }
        }
    }

    // Pass 2: on radj, start from the latest finish; each search collects exactly one SCC.
    SCC r;
    r.comp.assign(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {
        int s = order[i];
        if (r.comp[s]) continue;
        r.comp[s] = ++r.count;
        st.push_back(s);
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : radj[u]) {
                if (!r.comp[v]) {
                    r.comp[v] = r.count;
                    st.push_back(v);
                }
            }
        }
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<long long> k(n + 1);
    for (int v = 1; v <= n; ++v) cin >> k[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
    }
    SCC r = kosaraju(adj);

    vector<long long> coins(r.count + 1, 0), best(r.count + 1, 0);
    for (int v = 1; v <= n; ++v) coins[r.comp[v]] += k[v];
    vector<vector<int>> dag(r.count + 1);  // condensation edges (duplicates are harmless)
    for (int u = 1; u <= n; ++u)
        for (int v : adj[u])
            if (r.comp[u] != r.comp[v]) dag[r.comp[u]].push_back(r.comp[v]);

    vector<int> order = topo_sort(dag);   // a DAG: all count components are placed
    long long answer = 0;
    for (int i = r.count - 1; i >= 0; --i) {  // backwards: every successor d of c is final
        int c = order[i];
        long long next = 0;
        for (int d : dag[c]) next = max(next, best[d]);
        best[c] = coins[c] + next;
        answer = max(answer, best[c]);
    }
    cout << answer << '\n';
    return 0;
}
