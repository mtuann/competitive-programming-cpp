// Problem: Tree Isomorphism I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1700
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/tree-isomorphism/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/tree-isomorphism/treeisomorphism1/
// Idea: both trees are rooted at 1. Give every rooted subtree the id of its sorted list of child ids, with ONE
// dictionary for both trees (TreeCanon of templates/graphs/tree-isomorphism-rooted.cpp); YES iff the root ids match.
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
        TreeCanon canon;  // one dictionary for both trees of this test
        bool same = canon.encode(a, 1) == canon.encode(b, 1);
        cout << (same ? "YES" : "NO") << '\n';
    }
    return 0;
}
