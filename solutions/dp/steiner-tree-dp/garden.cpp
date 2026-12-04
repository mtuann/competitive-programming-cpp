// Codeforces 152E Garden: an n x m garden (n * m <= 200) with a_ij flowers (1..1000) per square and k <= 7
// important squares; cover squares with concrete so that the important squares are connected (4-neighborhood)
// through covered squares, killing as few flowers as possible. Print the total and the plan ('X' covered, '.' not);
// any optimal plan is accepted.
// Idea: Steiner tree with VERTEX weights, the same DP as Luogu P4294 except that the terminals have a weight too:
// dp[S][v] counts every chosen square once, so a merge at v subtracts a[v]; Dijkstra moves to a neighbor w for
// a[w]. 3^7 * 200 + 2^7 * 800 log steps: instant.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/steiner-tree-dp/
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    const int C = n * m;
    vector<int> a(C), term(k);
    for (int& x : a) scanf("%d", &x);
    for (int& t : term) {
        int x, y;
        scanf("%d %d", &x, &y);
        t = (x - 1) * m + (y - 1);
    }
    const int full = (1 << k) - 1, INF = 1 << 29;  // a real cost is at most 200 * 1000
    vector<vector<int>> dp(1 << k, vector<int>(C, INF)), split(1 << k, vector<int>(C, 0)), from(1 << k, vector<int>(C, -1));
    for (int i = 0; i < k; ++i) dp[1 << i][term[i]] = a[term[i]];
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
            const int r = v / m, c = v % m;
            const int nb[4] = {r > 0 ? v - m : -1, r + 1 < n ? v + m : -1, c > 0 ? v - 1 : -1, c + 1 < m ? v + 1 : -1};
            for (int w : nb)
                if (w >= 0 && dv + a[w] < d[w]) d[w] = dv + a[w], from[S][w] = v, split[S][w] = 0, pq.push({d[w], w});
        }
    }
    vector<char> used(C, 0);
    function<void(int, int)> walk = [&](int S, int v) {
        used[v] = 1;
        if (from[S][v] >= 0) walk(S, from[S][v]);
        else if (split[S][v]) walk(split[S][v], v), walk(S ^ split[S][v], v);
    };
    walk(full, term[0]);  // every optimal tree contains term[0]
    printf("%d\n", dp[full][term[0]]);
    for (int r = 0; r < n; ++r) {
        for (int c = 0; c < m; ++c) putchar(used[r * m + c] ? 'X' : '.');
        putchar('\n');
    }
    return 0;
}
