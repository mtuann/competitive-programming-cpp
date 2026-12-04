// Brute force for Flight Routes: Dijkstra in which every city may be popped up to k times; the j-th pop of city n
// is the price of the j-th cheapest route. O(k (n + m) log(k m)).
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
