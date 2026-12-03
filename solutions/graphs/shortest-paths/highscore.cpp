// Problem: High Score
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1673
// Topic: shortest paths, Bellman-Ford with negative-cycle propagation
// Idea: maximise the score = minimise the negated score. Bellman-Ford from room 1 on weights -x; a vertex whose distance
// still improves after n - 1 rounds is on or after a reachable negative cycle, so it is -infinity, and so is everything
// it reaches (n more rounds spread the mark). Print -1 iff room n is -infinity; a cycle that cannot reach room n is harmless.

#include <iostream>
#include <tuple>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<tuple<int, int, long long>> edges(m);
    for (auto &[a, b, x] : edges) {
        cin >> a >> b >> x;
        x = -x;  // maximum score = minus the shortest distance
    }

    const long long INF = 4e18, NEG_INF = -INF;
    vector<long long> dist(n + 1, INF);
    dist[1] = 0;
    for (int round = 1; round <= n - 1; ++round) {
        bool changed = false;
        for (auto [a, b, w] : edges)
            if (dist[a] != INF && dist[a] + w < dist[b]) dist[b] = dist[a] + w, changed = true;
        if (!changed) break;
    }
    for (int round = 1; round <= n; ++round) {  // spread -infinity from every edge that still improves
        bool changed = false;
        for (auto [a, b, w] : edges) {
            if (dist[a] == INF || dist[b] == NEG_INF) continue;
            if (dist[a] == NEG_INF || dist[a] + w < dist[b]) dist[b] = NEG_INF, changed = true;
        }
        if (!changed) break;
    }

    cout << (dist[n] == NEG_INF ? -1 : -dist[n]) << '\n';
    return 0;
}
