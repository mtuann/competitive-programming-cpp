// Luogu P3264 [JLOI2015] 管道连接 (pipe connection): n <= 1000 stations, m <= 3000 possible channels (u, v, w),
// 0 <= w <= 2e4; p <= 10 important stations, each with a frequency c (1 <= c <= p). Build channels of minimum
// total cost so that any two important stations with the same frequency are connected.
// Idea: a Steiner FOREST. (1) The Steiner tree DP over the p important stations gives g[S] = the cheapest tree
// that connects the stations of S, for every S (min over v of dp[S][v]). (2) An optimal forest splits the
// frequencies into groups, one tree per group: a second subset DP over frequency sets,
// h[X] = min(g[stations of X], min over proper nonempty Y of X: h[Y] + h[X \ Y]); the answer is h[all frequencies].
// Cost: 3^p n + 2^p m log m for (1), 3^f for (2) with f <= p frequencies.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/steiner-tree-dp/
#include <algorithm>
#include <cstdio>
#include <functional>
#include <map>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, p;
    if (scanf("%d %d %d", &n, &m, &p) != 3) return 0;
    vector<vector<pair<int, int>>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        scanf("%d %d %d", &u, &v, &w);
        adj[u].push_back({v, w}), adj[v].push_back({u, w});
    }
    vector<int> term(p);
    map<int, int> freqId;
    vector<int> stationsOf;  // stationsOf[f] = mask of the important stations with frequency f
    for (int i = 0; i < p; ++i) {
        int c;
        scanf("%d %d", &c, &term[i]);
        if (!freqId.count(c)) freqId[c] = (int)stationsOf.size(), stationsOf.push_back(0);
        stationsOf[freqId[c]] |= 1 << i;
    }
    const int INF = 1 << 29;  // a real cost is at most 999 * 2e4 < 2^25; two INF still fit in int
    const int full = (1 << p) - 1;
    vector<vector<int>> dp(1 << p, vector<int>(n + 1, INF));
    vector<int> g(1 << p, INF);
    for (int i = 0; i < p; ++i) dp[1 << i][term[i]] = 0;
    for (int S = 1; S <= full; ++S) {
        vector<int>& d = dp[S];
        for (int T = (S - 1) & S; T > 0; T = (T - 1) & S) {
            if (!(T & S & -S)) continue;
            const vector<int>&a = dp[T], &b = dp[S ^ T];
            for (int v = 1; v <= n; ++v) d[v] = min(d[v], a[v] + b[v]);
        }
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;
        for (int v = 1; v <= n; ++v)
            if (d[v] < INF) pq.push({d[v], v});
        while (!pq.empty()) {
            auto [dv, v] = pq.top();
            pq.pop();
            if (dv != d[v]) continue;
            for (auto [w, c] : adj[v])
                if (dv + c < d[w]) d[w] = dv + c, pq.push({d[w], w});
        }
        g[S] = *min_element(d.begin() + 1, d.end());
    }
    const int F = (int)stationsOf.size();
    vector<int> h(1 << F, INF);
    h[0] = 0;
    for (int X = 1; X < 1 << F; ++X) {
        int S = 0;
        for (int f = 0; f < F; ++f)
            if (X >> f & 1) S |= stationsOf[f];
        h[X] = g[S];                                       // one tree for all frequencies of X
        for (int Y = (X - 1) & X; Y > 0; Y = (Y - 1) & X)  // or two independent parts
            h[X] = min(h[X], h[Y] + h[X ^ Y]);
    }
    printf("%d\n", h[(1 << F) - 1]);
    return 0;
}
