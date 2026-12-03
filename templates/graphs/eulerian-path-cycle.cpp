// Template: Eulerian path / cycle (Hierholzer's algorithm, iterative)
// Signal: a walk that uses every edge exactly once: "every road / street / teleporter / domino once".
// Assumes: vertices 1..n (adjacency of size n + 1, index 0 unused), edges read directly; edges get ids
//   0..m-1, so parallel edges and self-loops are fine; isolated vertices are ignored; with m = 0 the walk
//   is the single start vertex.
// Exposes: EulerUndirected(n) / EulerDirected(n) with add_edge(u, v);
//   walk(s): Hierholzer from s, the m + 1 vertices of the walk, or {} when some edge cannot be reached
//   (a valid trail only when the degree conditions hold for a walk from s: cycle() and path() check them);
//   cycle(s = 0), path(s = 0): {} when no Eulerian cycle / path exists (from s; s = 0 lets the code choose).
// Complexity: O(n + m) time, O(n + m) memory; the stack is explicit, so a walk of 10^6 edges cannot overflow it.
// Main trap: degrees alone do not prove existence: the edges must be connected, so check size == m + 1
//   (walk does it); an undirected edge sits in two lists, so mark it used by id.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/eulerian-path-cycle/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/eulerian-path-cycle/maildelivery/

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct EulerUndirected {
    int n, m = 0;
    vector<vector<pair<int, int>>> adj;  // adj[v] = {neighbour, edge id}
    vector<int> deg;

    explicit EulerUndirected(int n) : n(n), adj(n + 1), deg(n + 1, 0) {}

    void add_edge(int u, int v) {
        adj[u].push_back({v, m});
        adj[v].push_back({u, m});
        ++deg[u], ++deg[v], ++m;
    }

    vector<int> walk(int s) const {
        vector<int> ptr(n + 1, 0), st = {s}, path;
        vector<char> used(m, 0);
        while (!st.empty()) {
            int v = st.back();
            while (ptr[v] < (int)adj[v].size() && used[adj[v][ptr[v]].second]) ++ptr[v];
            if (ptr[v] == (int)adj[v].size()) {   // no unused edge left at v: v is final
                path.push_back(v);
                st.pop_back();
            } else {                              // follow one unused edge
                auto [to, id] = adj[v][ptr[v]++];
                used[id] = 1;
                st.push_back(to);
            }
        }
        if ((int)path.size() != m + 1) return {};  // some edge was never reached
        reverse(path.begin(), path.end());
        return path;
    }

    vector<int> cycle(int s = 0) const {
        for (int v = 1; v <= n; ++v)
            if (deg[v] % 2) return {};
        return walk(s ? s : any_vertex_with_edge());
    }

    vector<int> path(int s = 0) const {
        vector<int> odd;
        for (int v = 1; v <= n; ++v)
            if (deg[v] % 2) odd.push_back(v);
        if (odd.empty()) return walk(s ? s : any_vertex_with_edge());
        if (odd.size() != 2 || (s && s != odd[0] && s != odd[1])) return {};
        return walk(s ? s : odd[0]);
    }

private:
    int any_vertex_with_edge() const {
        for (int v = 1; v <= n; ++v)
            if (deg[v]) return v;
        return 1;
    }
};

struct EulerDirected {
    int n, m = 0;
    vector<vector<int>> adj;  // adj[v] = heads of the edges leaving v
    vector<int> in, out;

    explicit EulerDirected(int n) : n(n), adj(n + 1), in(n + 1, 0), out(n + 1, 0) {}

    void add_edge(int u, int v) {
        adj[u].push_back(v);
        ++out[u], ++in[v], ++m;
    }

    vector<int> walk(int s) const {
        vector<int> ptr(n + 1, 0), st = {s}, path;
        while (!st.empty()) {
            int v = st.back();
            if (ptr[v] == (int)adj[v].size()) {   // every edge leaving v is used: v is final
                path.push_back(v);
                st.pop_back();
            } else {
                st.push_back(adj[v][ptr[v]++]);   // each directed edge sits in one list only
            }
        }
        if ((int)path.size() != m + 1) return {};
        reverse(path.begin(), path.end());
        return path;
    }

    vector<int> cycle(int s = 0) const {
        for (int v = 1; v <= n; ++v)
            if (in[v] != out[v]) return {};
        return walk(s ? s : any_vertex_with_edge());
    }

    // An Eulerian path; it starts at the vertex with out = in + 1 (or anywhere when all are balanced).
    vector<int> path(int s = 0) const {
        int start = 0, ends = 0;
        for (int v = 1; v <= n; ++v) {
            int d = out[v] - in[v];
            if (d == 1 && !start) start = v;
            else if (d == -1) ++ends;
            else if (d != 0) return {};
        }
        if (ends != (start ? 1 : 0)) return {};
        if (!start) start = s ? s : any_vertex_with_edge();
        if (s && s != start) return {};
        return walk(start);
    }

private:
    int any_vertex_with_edge() const {
        for (int v = 1; v <= n; ++v)
            if (out[v]) return v;
        return 1;
    }
};

// Demo: reads "n m" and m edges "u v" of an undirected graph; prints an Eulerian path or IMPOSSIBLE.
int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    EulerUndirected g(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        g.add_edge(u, v);
    }
    vector<int> p = g.path();
    if (p.empty()) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
    return 0;
}
