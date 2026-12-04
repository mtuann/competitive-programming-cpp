// Checker for CSES 2177 Strongly Connected Edges: ./check <in> <sol_out> <brute_out>; exit 0 = accept.
// - If the solution prints IMPOSSIBLE, no strong orientation may exist. The brute output says so when given;
//   on max tests (brute_out empty) the checker decides it itself: the graph is disconnected, or a spanning-tree
//   edge is a bridge by XOR hashing (random 64-bit labels on non-tree edges; a tree edge is covered by no
//   cycle iff the XOR of its subtree is 0; wrong with probability about m / 2^64).
// - Otherwise line i must be edge i in one of its two directions, and the directed graph must be strongly
//   connected (every node reachable from 1, and 1 reachable from every node).
#include <fstream>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int n, m;
vector<pair<int, int>> e;

bool orientable() {
    vector<vector<pair<int, int>>> adj(n + 1);
    for (int i = 0; i < m; ++i) adj[e[i].first].push_back({e[i].second, i}), adj[e[i].second].push_back({e[i].first, i});
    vector<int> par(n + 1, 0), pe(n + 1, -1), order{1};
    vector<char> seen(n + 1, 0), tree(m, 0);
    seen[1] = 1;
    for (size_t h = 0; h < order.size(); ++h)
        for (auto [w, id] : adj[order[h]])
            if (!seen[w]) seen[w] = 1, par[w] = order[h], pe[w] = id, tree[id] = 1, order.push_back(w);
    if ((int)order.size() < n) return false;
    mt19937_64 rng(20261204);
    vector<unsigned long long> x(n + 1, 0);
    for (int i = 0; i < m; ++i)
        if (!tree[i]) {
            unsigned long long r = rng();
            x[e[i].first] ^= r, x[e[i].second] ^= r;
        }
    for (int h = n - 1; h >= 1; --h) {
        int v = order[h];
        if (x[v] == 0) return false;  // the tree edge par[v] - v lies on no cycle
        x[par[v]] ^= x[v];
    }
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    in >> n >> m;
    e.resize(m);
    for (auto &[a, b] : e) in >> a >> b;
    string first;
    bool possible;
    if (bru >> first) possible = first != "IMPOSSIBLE";
    else possible = orientable();
    string tok;
    if (!(sol >> tok)) return 1;
    if (tok == "IMPOSSIBLE") return possible ? 1 : 0;
    if (!possible) return 1;
    vector<vector<int>> fw(n + 1), bw(n + 1);
    for (int i = 0; i < m; ++i) {
        long long a, b;
        try {
            a = stoll(tok);
        } catch (...) {
            return 1;
        }
        if (!(sol >> b)) return 1;
        bool same = a == e[i].first && b == e[i].second, rev = a == e[i].second && b == e[i].first;
        if (!same && !rev) return 1;
        fw[a].push_back(b), bw[b].push_back(a);
        if (i + 1 < m && !(sol >> tok)) return 1;
    }
    if (sol >> tok) return 1;  // extra output
    for (auto *g : {&fw, &bw}) {
        vector<char> seen(n + 1, 0);
        vector<int> st{1};
        seen[1] = 1;
        int cnt = 1;
        while (!st.empty()) {
            int v = st.back();
            st.pop_back();
            for (int w : (*g)[v])
                if (!seen[w]) seen[w] = 1, ++cnt, st.push_back(w);
        }
        if (cnt != n) return 1;
    }
    return 0;
}
