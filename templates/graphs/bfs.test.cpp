// Stress test: the BFS template vs Bellman-Ford-style relaxation (all edges cost 1) on random graphs.
// The template's demo main reads a graph from cin and prints dist and parent; we feed it through a
// stringstream and check: dist equals the true distances, parent[v] is a neighbour with dist one less.
#define main template_demo_main
#include "bfs.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>
#include <sstream>
#include <utility>

static void check(int n, const vector<pair<int, int>> &e, int s) {
    ostringstream in;
    in << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) in << a << ' ' << b << '\n';
    in << s << '\n';
    istringstream fin(in.str());
    ostringstream fout;
    streambuf *oldIn = cin.rdbuf(fin.rdbuf()), *oldOut = cout.rdbuf(fout.rdbuf());
    template_demo_main();
    cin.rdbuf(oldIn);
    cout.rdbuf(oldOut);
    istringstream res(fout.str());
    vector<int> dist(n), par(n);
    for (int &x : dist) res >> x;
    for (int &x : par) res >> x;
    // Brute force: relax every edge n times.
    const int INF = 1 << 29;
    vector<int> d(n, INF);
    d[s] = 0;
    for (int round = 0; round < n; ++round)
        for (auto [a, b] : e) d[b] = min(d[b], d[a] + 1), d[a] = min(d[a], d[b] + 1);
    set<pair<int, int>> adj;
    for (auto [a, b] : e) adj.insert({a, b}), adj.insert({b, a});
    for (int v = 0; v < n; ++v) {
        assert(dist[v] == (d[v] == INF ? -1 : d[v]));
        if (v == s || dist[v] == -1) {
            assert(par[v] == -1);
        } else {
            assert(adj.count({par[v], v}) && dist[par[v]] == dist[v] - 1);
        }
    }
}

int main() {
    check(1, {}, 0);                                   // one vertex
    check(2, {}, 1);                                   // unreachable vertex
    check(4, {{0, 1}, {1, 2}, {2, 3}, {0, 3}}, 0);     // a cycle: two routes to 2
    // The worked example of the topic page: dist = 0 1 1 2 2 2 3 3.
    check(8, {{0, 1}, {0, 2}, {1, 3}, {1, 4}, {2, 4}, {2, 5}, {4, 6}, {5, 7}, {6, 7}}, 0);
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 12;
        set<pair<int, int>> used;
        vector<pair<int, int>> e;
        int m = rng() % (n * 2 + 1);
        for (int i = 0; i < m && n > 1; ++i) {
            int a = rng() % n, b = rng() % n;
            if (a == b || used.count({min(a, b), max(a, b)})) continue;
            used.insert({min(a, b), max(a, b)});
            e.push_back({a, b});
        }
        check(n, e, rng() % n);
    }
    cout << "bfs: ok\n";
    return 0;
}
