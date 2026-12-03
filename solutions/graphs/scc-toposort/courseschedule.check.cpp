// Checker for CSES 1679 Course Schedule: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Any valid order is accepted. "IMPOSSIBLE" is accepted only when the graph has a directed cycle, which the
// checker finds itself by an iterative three-colour DFS (so max tests, with an empty <brute-out>, are checked too).
// When <brute-out> is not empty, the verdicts (order vs IMPOSSIBLE) must also agree.
#include <fstream>
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<int>> adj(n + 1);
    vector<pair<int, int>> e(m);
    for (auto &[a, b] : e) in >> a >> b, adj[a].push_back(b);

    vector<int> colour(n + 1, 0), it(n + 1, 0);  // 0 new, 1 on the stack, 2 finished
    bool cycle = false;
    for (int s = 1; s <= n && !cycle; ++s) {
        if (colour[s]) continue;
        vector<int> st = {s};
        colour[s] = 1;
        while (!st.empty() && !cycle) {
            int u = st.back();
            if (it[u] < (int)adj[u].size()) {
                int v = adj[u][it[u]++];
                if (colour[v] == 1) cycle = true;
                else if (colour[v] == 0) colour[v] = 1, st.push_back(v);
            } else colour[u] = 2, st.pop_back();
        }
    }

    string first;
    if (!(sol >> first)) { cout << "rejected: empty output\n"; return 1; }
    string bfirst;
    bool haveBrute = static_cast<bool>(bru >> bfirst);
    if (haveBrute && (bfirst == "IMPOSSIBLE") != (first == "IMPOSSIBLE")) { cout << "rejected: verdict differs from brute\n"; return 1; }
    if (first == "IMPOSSIBLE") {
        if (!cycle) { cout << "rejected: IMPOSSIBLE but the graph is acyclic\n"; return 1; }
        return 0;
    }
    if (cycle) { cout << "rejected: printed an order but the graph has a cycle\n"; return 1; }
    vector<int> pos(n + 1, -1);
    for (int i = 0; i < n; ++i) {
        long long v;
        if (i == 0) v = stoll(first);
        else if (!(sol >> v)) { cout << "rejected: too few numbers\n"; return 1; }
        if (v < 1 || v > n || pos[v] != -1) { cout << "rejected: not a permutation at position " << i << "\n"; return 1; }
        pos[v] = i;
    }
    string extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    for (auto [a, b] : e)
        if (pos[a] > pos[b]) { cout << "rejected: edge " << a << " -> " << b << " goes backwards\n"; return 1; }
    return 0;
}
