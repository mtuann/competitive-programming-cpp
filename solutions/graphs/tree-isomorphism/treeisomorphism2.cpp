// Problem: Tree Isomorphism II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1701
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/tree-isomorphism/
// Idea: the trees are not rooted. Every isomorphism maps centers to centers, and a tree has one center or two
// adjacent ones. Root A at one center, and B at each of its (one or two) centers; with ONE dictionary for both,
// the trees are isomorphic iff one of these root ids equals A's. Centers come from peeling leaves layer by layer.
// Vertices 1..n are read directly. O(n log n) per test, sum of n <= 10^5.

#include <algorithm>
#include <iostream>
#include <map>
#include <vector>

using namespace std;

struct TreeCanon {
    map<vector<int>, int> id_of;  // sorted list of child ids -> id, shared by all trees
    vector<int> type;             // type[v] = id of the subtree of v (after encode)

    int get_id(const vector<int>& sig) {
        auto it = id_of.find(sig);
        if (it != id_of.end()) return it->second;
        int id = (int)id_of.size();  // a new shape gets the next free id
        id_of.emplace(sig, id);
        return id;
    }

    int encode(const vector<vector<int>>& adj, int root) {
        int n = (int)adj.size() - 1;
        vector<int> parent(n + 1, 0), order = {root};  // BFS order: parents before children
        for (int i = 0; i < (int)order.size(); ++i) {
            int u = order[i];
            for (int v : adj[u])
                if (v != parent[u]) parent[v] = u, order.push_back(v);
        }
        type.assign(n + 1, -1);
        for (int i = n - 1; i >= 0; --i) {  // reverse BFS order: children before parents
            int u = order[i];
            vector<int> sig;
            for (int v : adj[u])
                if (v != parent[u]) sig.push_back(type[v]);
            sort(sig.begin(), sig.end());
            type[u] = get_id(sig);
        }
        return type[root];
    }
};

// The one or two centers: remove all leaves, layer by layer, until at most 2 vertices are left.
vector<int> centers(const vector<vector<int>>& adj) {
    int n = (int)adj.size() - 1;
    if (n == 1) return {1};
    vector<int> deg(n + 1), layer;
    for (int v = 1; v <= n; ++v) {
        deg[v] = (int)adj[v].size();
        if (deg[v] == 1) layer.push_back(v);
    }
    int left = n;
    while (left > 2) {
        left -= (int)layer.size();
        vector<int> next;
        for (int u : layer)
            for (int v : adj[u])
                if (--deg[v] == 1) next.push_back(v);
        layer = next;
    }
    return layer;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<vector<int>> a(n + 1), b(n + 1);
        for (auto* g : {&a, &b})
            for (int i = 0; i < n - 1; ++i) {
                int u, v;
                cin >> u >> v;
                (*g)[u].push_back(v);
                (*g)[v].push_back(u);
            }
        vector<int> ca = centers(a), cb = centers(b);
        bool same = false;
        if (ca.size() == cb.size()) {
            TreeCanon canon;  // one dictionary for both trees of this test
            int ida = canon.encode(a, ca[0]);
            for (int c : cb) same = same || canon.encode(b, c) == ida;
        }
        cout << (same ? "YES" : "NO") << '\n';
    }
    return 0;
}
