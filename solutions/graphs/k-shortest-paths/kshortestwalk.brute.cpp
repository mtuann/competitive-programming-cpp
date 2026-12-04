// Brute force for K-Shortest Walk: Dijkstra in which every vertex may be popped up to K times; the j-th pop of a
// vertex is the length of its j-th shortest walk from s, so the pops of t are the answer.
// O(K (N + M) log(K M)): fine for the small tests only.
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, s, t, k;
    if (scanf("%d %d %d %d %d", &n, &m, &s, &t, &k) != 5) return 0;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long c;
        scanf("%d %d %lld", &u, &v, &c);
        adj[u].push_back({v, c});
    }
    vector<int> pops(n, 0);
    vector<long long> ans;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    pq.push({0, s});
    while (!pq.empty() && static_cast<int>(ans.size()) < k) {
        auto [d, v] = pq.top();
        pq.pop();
        if (pops[v] >= k) continue;
        ++pops[v];
        if (v == t) ans.push_back(d);
        for (auto [to, c] : adj[v]) pq.push({d + c, to});
    }
    for (int i = 0; i < k; ++i) printf("%lld\n", i < static_cast<int>(ans.size()) ? ans[i] : -1LL);
}
