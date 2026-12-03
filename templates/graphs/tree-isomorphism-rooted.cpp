// Template: rooted tree isomorphism by canonical subtree ids (AHU), no recursion
// Signal: two rooted trees, children may be reordered, only the shape matters ("can they be drawn the same?").
// Assumes: vertices 1..n, adj of size n + 1 (index 0 unused), the graph is a tree, the root is given.
// Exposes: TreeCanon canon; canon.encode(adj, root) returns the id of the tree rooted at root and fills
//          canon.type[1..n] (the id of every rooted subtree). Ids come from ONE dictionary (sorted child ids -> id)
//          shared by every call on the same object, so two rooted trees are isomorphic iff their root ids,
//          computed by the same TreeCanon, are equal. A leaf always gets the id of the empty list.
// Complexity: O(n log n) time (sorting child lists, map lookups on vectors whose total length is n - 1), O(n) memory.
// Main trap: a fresh dictionary per tree (ids then mean different shapes), or forgetting to sort the child ids.
// Demo input: n, then n - 1 edges of tree A, then n - 1 edges of tree B, both rooted at 1.
// Demo output: the ids type[1..n] of A, of B, then YES or NO.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/tree-isomorphism/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/tree-isomorphism/treeisomorphism1/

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
    int n;
    if (!(cin >> n)) return 0;
    vector<vector<int>> a(n + 1), b(n + 1);
    for (auto* g : {&a, &b})
        for (int i = 0; i < n - 1; ++i) {
            int u, v;
            cin >> u >> v;
            (*g)[u].push_back(v);
            (*g)[v].push_back(u);
        }
    TreeCanon canon;
    int ra = canon.encode(a, 1);
    for (int v = 1; v <= n; ++v) cout << canon.type[v] << (v == n ? '\n' : ' ');
    int rb = canon.encode(b, 1);
    for (int v = 1; v <= n; ++v) cout << canon.type[v] << (v == n ? '\n' : ' ');
    cout << (ra == rb ? "YES" : "NO") << '\n';
    return 0;
}
