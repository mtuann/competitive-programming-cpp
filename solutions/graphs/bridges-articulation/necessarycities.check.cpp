// Checker for CSES 2077 Necessary Cities: "You may print the cities in any order."
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution prints k and then k distinct cities that are exactly the cut vertices of the graph,
// in any order. The cut vertices are computed here from the input (so max tests, where <brute-output> is empty,
// are checked too) with the checker's own iterative DFS: up[v] = the smallest depth reached by a back edge from
// the subtree of v; a non-root p is a cut vertex when some child v has up[v] >= depth[p], the root when it has
// two or more children. When <brute-output> is not empty, its k must agree as well.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<pair<int, int>>> adj(n + 1);  // (neighbour, road id)
    for (int i = 0; i < m; ++i) {
        int a, b;
        in >> a >> b;
        adj[a].push_back({b, i});
        adj[b].push_back({a, i});
    }

    vector<int> par(n + 1, 0), parEdge(n + 1, -1), depth(n + 1, -1), up(n + 1, 0), it(n + 1, 0), children(n + 1, 0);
    vector<char> cut(n + 1, 0);
    vector<int> st = {1};
    depth[1] = up[1] = 0;
    while (!st.empty()) {
        int u = st.back();
        if (it[u] < (int)adj[u].size()) {
            auto [v, id] = adj[u][it[u]++];
            if (id == parEdge[u]) continue;
            if (depth[v] == -1) {
                depth[v] = up[v] = depth[u] + 1, par[v] = u, parEdge[v] = id;
                ++children[u];
                st.push_back(v);
            } else {
                up[u] = min(up[u], depth[v]);
            }
        } else {
            st.pop_back();
            if (u != 1) {
                int p = par[u];
                up[p] = min(up[p], up[u]);
                if (p != 1 && up[u] >= depth[p]) cut[p] = 1;
            }
        }
    }
    if (children[1] >= 2) cut[1] = 1;
    vector<int> want;
    for (int v = 1; v <= n; ++v)
        if (cut[v]) want.push_back(v);

    long long k;
    if (!(sol >> k)) return reject("no k");
    long long bk;
    if (brute >> bk && bk != k) return reject("k = " + to_string(k) + ", the brute force says " + to_string(bk));
    if (k != (long long)want.size()) return reject("k = " + to_string(k) + ", there are " + to_string(want.size()) + " necessary cities");
    vector<int> got(k);
    for (auto &v : got)
        if (!(sol >> v)) return reject("fewer than k cities");
    string extra;
    if (sol >> extra) return reject("extra output");
    sort(got.begin(), got.end());
    if (got != want) return reject("the printed cities are not the necessary cities");
    return 0;
}
