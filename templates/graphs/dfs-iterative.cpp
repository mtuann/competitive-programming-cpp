// Template: iterative DFS
// Signal: traversal or component discovery is needed, but recursion depth may be risky.
// Assumes: stack order is acceptable and distance layers are not the proof-critical object; vertices are 0-based, 0..n-1.
// Exposes: one explicit stack traversal skeleton plus visited/order arrays.
//          Neighbours are pushed in reverse, so `order` is the same preorder as a recursive DFS.
// Complexity: O(n + m) time; the stack may hold up to m entries (a vertex can be pushed once per edge).
// Main trap: expecting BFS-style shortest-path guarantees from a DFS traversal order.
// Demo input: n m, then m undirected edges "u v" (0-based), then the source.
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
    vector<vector<int>> graph(vertices);
    for (int i = 0; i < edges; ++i) {
        int a, b;
        cin >> a >> b;
        graph[a].push_back(b);
        graph[b].push_back(a);
    }
    int source;
    cin >> source;

    int n = static_cast<int>(graph.size());
    vector<int> visited(n, 0);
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
        for (int i = static_cast<int>(graph[u].size()) - 1; i >= 0; --i) {
            int v = graph[u][i];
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
