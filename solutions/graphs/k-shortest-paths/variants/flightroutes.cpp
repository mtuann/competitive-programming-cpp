// Problem: Flight Routes (CSES 1196)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1196
// Topic: k shortest walks, capped Dijkstra (variant of the Eppstein-template solution)
// Idea: run Dijkstra on (distance, city) states but let every city be popped up to k times instead of once.
//   The j-th pop of a city is its j-th shortest walk from city 1 (an exchange argument: each walk's prefix is one of
//   the first k walks to that prefix's end), so the j-th pop of city n is the j-th cheapest route.
//   With k <= 10: O(k (n + m) log(k m)) time, O(k m) heap entries. Cities 1..n are read directly.
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long c;
        scanf("%d %d %lld", &a, &b, &c);
        adj[a].push_back({b, c});
    }
    vector<int> pops(n + 1, 0);
    vector<long long> ans;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    pq.push({0, 1});
    while (!pq.empty() && static_cast<int>(ans.size()) < k) {
        auto [d, v] = pq.top();
        pq.pop();
        if (pops[v] >= k) continue;
        ++pops[v];
        if (v == n) ans.push_back(d);
        for (auto [to, c] : adj[v]) pq.push({d + c, to});
    }
    for (int i = 0; i < k; ++i) printf("%lld%c", ans[i], i + 1 < k ? ' ' : '\n');
}
