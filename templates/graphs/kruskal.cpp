// Template: Kruskal MST
// Signal: connect all vertices of an undirected weighted graph at minimum total cost, edges given as a list.
// Assumes: vertices 1..n (the DSU has n + 1 slots, slot 0 unused), so a judge's 1-based edges are read directly;
//          any weights (negative too), self-loops and parallel edges allowed.
// Exposes: kruskal(n, edges) -> {total, chosen, connected}; chosen = input positions (0-based) of the tree edges in
//          the order they were taken; equal weights are taken in input order (stable_sort).
// Complexity: O(m log m) time for the sort plus O(m alpha(n)) DSU work, O(n + m) memory.
// Main trap: an int total (n - 1 edges of 1e9 overflow) and no connectivity check (fewer than n - 1 edges taken).
// Demo input: n m, then m undirected edges "a b w".
// Demo output: the MST weight and, on the next line, the input numbers (1..m) of its edges; or IMPOSSIBLE.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/mst/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/mst/roadreparation/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct DSU {
    vector<int> parent, size;
    explicit DSU(int n) : parent(n + 1), size(n + 1, 1) {  // elements 1..n
        iota(parent.begin(), parent.end(), 0);
    }
    int find(int x) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x]);
    }
    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        return true;
    }
};

struct Edge {
    int u, v;
    long long w;
    int id;  // position in the input, kept through the sort
};

struct KruskalResult {
    long long total;
    vector<int> chosen;
    bool connected;
};

KruskalResult kruskal(int n, vector<Edge> edges) {
    stable_sort(edges.begin(), edges.end(), [](const Edge &a, const Edge &b) {
        return a.w < b.w;  // equal weights keep their input order
    });
    DSU dsu(n);
    long long total = 0;
    vector<int> chosen;
    for (const Edge &e : edges) {
        if ((int)chosen.size() == n - 1) break;  // the tree is complete
        if (dsu.unite(e.u, e.v)) {
            total += e.w;
            chosen.push_back(e.id);
        }
    }
    return {total, chosen, (int)chosen.size() == n - 1};
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<Edge> edges(m);
    for (int i = 0; i < m; ++i) {
        cin >> edges[i].u >> edges[i].v >> edges[i].w;
        edges[i].id = i;
    }
    KruskalResult r = kruskal(n, edges);
    if (!r.connected) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    long long total = r.total;
    cout << total << '\n';
    for (size_t k = 0; k < r.chosen.size(); ++k) cout << r.chosen[k] + 1 << (k + 1 < r.chosen.size() ? " " : "");
    cout << '\n';
    return 0;
}
