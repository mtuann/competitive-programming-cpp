// Luogu P4294 [WC2008] 游览计划 (tour plan): an N x M grid (N, M <= 10) of values 0..2^16; value 0 marks an
// attraction (K <= 10 of them), any other value is the number of volunteers a road cell needs. Choose cells so
// that all attractions are connected through chosen cells (4-neighborhood), minimizing the volunteers; print the
// total and the plan: 'x' attraction, 'o' chosen road cell, '_' unused (special judge: any optimal plan).
// Idea: Steiner tree with VERTEX weights. dp[S][v] = cheapest connected cell set containing the attractions of S and
// the cell v, counting v. Merge at v: dp[T][v] + dp[S\T][v] - a[v] (v is shared, count it once); move: dp[S][w] =
// dp[S][v] + a[w] for a neighbor w (Dijkstra on the grid). Then walk back through the choices to mark the cells.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/steiner-tree-dp/
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int N, M;
    if (scanf("%d %d", &N, &M) != 2) return 0;
    const int C = N * M;
    vector<int> a(C), term;
    for (int v = 0; v < C; ++v) {
        scanf("%d", &a[v]);
        if (a[v] == 0) term.push_back(v);
    }
    const int k = (int)term.size(), full = (1 << k) - 1;
    const int INF = 1 << 30;  // a real cost is at most 100 * 2^16 < 2^23; two INF still fit in int
    vector<vector<int>> dp(1 << k, vector<int>(C, INF)), split(1 << k, vector<int>(C, 0)), from(1 << k, vector<int>(C, -1));
    for (int i = 0; i < k; ++i) dp[1 << i][term[i]] = a[term[i]];
    auto neighbors = [&](int v, auto&& f) {
        int r = v / M, c = v % M;
        if (r > 0) f(v - M);
        if (r + 1 < N) f(v + M);
        if (c > 0) f(v - 1);
        if (c + 1 < M) f(v + 1);
    };
    for (int S = 1; S <= full; ++S) {
        vector<int>& d = dp[S];
        for (int T = (S - 1) & S; T > 0; T = (T - 1) & S) {
            if (!(T & S & -S)) continue;
            for (int v = 0; v < C; ++v)
                if (dp[T][v] + dp[S ^ T][v] - a[v] < d[v]) d[v] = dp[T][v] + dp[S ^ T][v] - a[v], split[S][v] = T;
        }
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;
        for (int v = 0; v < C; ++v)
            if (d[v] < INF) pq.push({d[v], v});
        while (!pq.empty()) {
            const int dv = pq.top().first, v = pq.top().second;
            pq.pop();
            if (dv != d[v]) continue;
            neighbors(v, [&](int w) {
                if (dv + a[w] < d[w]) d[w] = dv + a[w], from[S][w] = v, split[S][w] = 0, pq.push({d[w], w});
            });
        }
    }
    vector<char> used(C, 0);
    int best = 0;
    if (k > 0) {
        int root = term[0];  // every optimal tree contains term[0], so dp[full][term[0]] is the optimum
        best = dp[full][root];
        function<void(int, int)> walk = [&](int S, int v) {
            used[v] = 1;
            if (from[S][v] >= 0) walk(S, from[S][v]);
            else if (split[S][v]) walk(split[S][v], v), walk(S ^ split[S][v], v);
        };
        walk(full, root);
    }
    printf("%d\n", best);
    for (int r = 0; r < N; ++r) {
        for (int c = 0; c < M; ++c) {
            int v = r * M + c;
            putchar(a[v] == 0 ? 'x' : used[v] ? 'o' : '_');
        }
        putchar('\n');
    }
    return 0;
}
