// Template: Prüfer code of a labeled tree (encode and decode), linear time
// Signal: a labeled tree <-> a sequence of n - 2 labels; counting labeled trees (Cayley n^(n-2), trees with given degrees).
// Assumes: vertices 1..n with n >= 2 (vertex 0 unused); adj has size n + 1 and is the undirected adjacency list of a tree;
//          every code value is in 1..n.
// Exposes: prufer_encode(adj): the code (length n - 2): remove the smallest leaf n - 2 times, writing its neighbor;
//          prufer_decode(code): the n - 1 edges {leaf, neighbor} in removal order, the last one {leaf, n};
//          prufer_decode_heap(code): the same edges with a min-heap of leaves, O(n log n).
// Complexity: O(n) time and memory for prufer_encode and prufer_decode; O(n log n) for prufer_decode_heap.
// Main trap: when a removed leaf turns its neighbor x into a leaf with x < ptr, x is the new smallest leaf:
//            take it at once; moving the pointer on would skip it forever.
// Demo input: n, then the n - 2 code values (CSES 1134 format).
// Demo output: the n - 1 edges "a b" of the tree, one per line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/prufer-code/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/prufer-code/prufercode/

#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

vector<int> prufer_encode(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    // Root at n: n is never removed (with 3 or more vertices left there are 2 leaves, one of them below n),
    // so the remaining neighbor of a removed leaf is always its parent.
    vector<int> parent(n + 1, 0), order{n};
    order.reserve(n);
    for (int i = 0; i < static_cast<int>(order.size()); ++i)
        for (int v : adj[order[i]])
            if (v != parent[order[i]]) parent[v] = order[i], order.push_back(v);
    vector<int> deg(n + 1), code;
    for (int v = 1; v <= n; ++v) deg[v] = static_cast<int>(adj[v].size());
    code.reserve(n - 2);
    int ptr = 1;
    while (deg[ptr] != 1) ++ptr;
    int leaf = ptr;
    for (int i = 0; i < n - 2; ++i) {
        int next = parent[leaf];
        code.push_back(next);
        if (--deg[next] == 1 && next < ptr) {
            leaf = next;  // the new leaf is smaller than every leaf the pointer can see
        } else {
            ++ptr;
            while (deg[ptr] != 1) ++ptr;
            leaf = ptr;
        }
    }
    return code;
}

vector<pair<int, int>> prufer_decode(const vector<int>& code) {
    int n = static_cast<int>(code.size()) + 2;
    vector<int> deg(n + 1, 1);  // deg(v) = 1 + (number of times v occurs in the code)
    for (int x : code) ++deg[x];
    vector<pair<int, int>> edges;
    edges.reserve(n - 1);
    int ptr = 1;
    while (deg[ptr] != 1) ++ptr;
    int leaf = ptr;
    for (int x : code) {
        edges.push_back({leaf, x});
        if (--deg[x] == 1 && x < ptr) {
            leaf = x;
        } else {
            ++ptr;
            while (deg[ptr] != 1) ++ptr;
            leaf = ptr;
        }
    }
    edges.push_back({leaf, n});  // the two vertices left: the last leaf and n
    return edges;
}

vector<pair<int, int>> prufer_decode_heap(const vector<int>& code) {
    int n = static_cast<int>(code.size()) + 2;
    vector<int> deg(n + 1, 1);
    for (int x : code) ++deg[x];
    priority_queue<int, vector<int>, greater<int>> leaves;
    for (int v = 1; v <= n; ++v)
        if (deg[v] == 1) leaves.push(v);
    vector<pair<int, int>> edges;
    edges.reserve(n - 1);
    for (int x : code) {
        int leaf = leaves.top();
        leaves.pop();
        edges.push_back({leaf, x});
        if (--deg[x] == 1) leaves.push(x);
    }
    int a = leaves.top();
    leaves.pop();
    edges.push_back({a, leaves.top()});  // the second one is n
    return edges;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> code(n - 2);
    for (int& x : code) cin >> x;
    for (auto [a, b] : prufer_decode(code)) cout << a << ' ' << b << '\n';
    return 0;
}
