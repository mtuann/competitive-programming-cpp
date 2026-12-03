// Checker for CSES 2076 Necessary Roads: "You may print the roads in any order."
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution prints k and then k roads that are exactly the bridges of the graph, in any order
// and with either endpoint first. The bridges are computed here from the input (so max tests, where
// <brute-output> is empty, are checked too) by covering counts on a DFS tree: the tree edge v - parent(v) is a
// bridge when no back edge leaves the subtree of v upwards (back edges whose lower end is in the subtree minus
// those whose upper end is in it). When <brute-output> is not empty, its k must agree as well.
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

    // Iterative DFS from 1 (the graph is connected): parent, parent road, depth, preorder.
    vector<int> par(n + 1, 0), parEdge(n + 1, -1), depth(n + 1, -1), order, it(n + 1, 0);
    vector<long long> cover(n + 1, 0);
    vector<int> st = {1};
    depth[1] = 0;
    order.push_back(1);
    while (!st.empty()) {
        int u = st.back();
        if (it[u] < (int)adj[u].size()) {
            auto [v, id] = adj[u][it[u]++];
            if (id == parEdge[u]) continue;
            if (depth[v] == -1) {
                depth[v] = depth[u] + 1, par[v] = u, parEdge[v] = id;
                order.push_back(v);
                st.push_back(v);
            } else if (depth[v] < depth[u]) {  // back edge u -> ancestor v, seen once from the lower end
                ++cover[u];
                --cover[v];
            }
        } else {
            st.pop_back();
        }
    }
    vector<pair<int, int>> bridges;
    for (int i = (int)order.size() - 1; i > 0; --i) {
        int v = order[i];
        if (cover[v] == 0) bridges.push_back({min(v, par[v]), max(v, par[v])});
        cover[par[v]] += cover[v];
    }
    sort(bridges.begin(), bridges.end());

    long long k;
    if (!(sol >> k)) return reject("no k");
    long long bk;
    if (brute >> bk && bk != k) return reject("k = " + to_string(k) + ", the brute force says " + to_string(bk));
    if (k != (long long)bridges.size()) return reject("k = " + to_string(k) + ", there are " + to_string(bridges.size()) + " necessary roads");
    vector<pair<int, int>> got(k);
    for (auto &[a, b] : got) {
        if (!(sol >> a >> b)) return reject("fewer than k roads");
        if (a > b) swap(a, b);
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    sort(got.begin(), got.end());
    if (got != bridges) return reject("the printed roads are not the necessary roads");
    return 0;
}
