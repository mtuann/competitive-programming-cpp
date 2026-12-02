// Template: iterative DFS
// Signal: traversal or component discovery is needed, but recursion depth may be risky.
// Assumes: stack order is acceptable and distance layers are not the proof-critical object; vertices are 1..n
//          (adj has n + 1 lists, adj[0] unused), so a judge's 1-based edges are read directly.
// Exposes: one explicit stack traversal skeleton plus visited/order arrays.
//          Neighbours are pushed in reverse, so `order` is the same preorder as a recursive DFS.
// Complexity: O(n + m) time; the stack may hold up to m entries (a vertex can be pushed once per edge).
// Main trap: expecting BFS-style shortest-path guarantees from a DFS traversal order.
// Demo input: n m, then m undirected edges "u v" (1 <= u, v <= n), then the source.
// Demo output: the vertices reachable from the source, in DFS preorder.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/bfs-dfs/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/graph-modeling/countingrooms/

#include <iostream>
#include <stack>
#include <vector>

using namespace std;

int main() {
    int vertices, edges;
    cin >> vertices >> edges;
    vector<vector<int>> adj(vertices + 1);  // adj[0] stays empty
    for (int i = 0; i < edges; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int source;
    cin >> source;

    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    vector<int> visited(n + 1, 0);
    vector<int> order;
    stack<int> st;

    st.push(source);
    while (!st.empty()) {
        int u = st.top();
        st.pop();
        if (visited[u]) {
            continue;
        }
        visited[u] = 1;
        order.push_back(u);
        for (int i = static_cast<int>(adj[u].size()) - 1; i >= 0; --i) {
            int v = adj[u][i];
            if (!visited[v]) {
                st.push(v);
            }
        }
    }

    for (int x : order) {
        cout << x << ' ';
    }
    cout << '\n';
    return 0;
}
