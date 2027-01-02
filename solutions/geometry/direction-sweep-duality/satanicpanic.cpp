// Problem: 1146H - Satanic Panic
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1146/H
// Topic: geometry, DP over the directed pairs sorted by direction (convex polygons as chains of increasing angle)
// Idea: five points form a pentagram exactly when they are in convex position. Walk a convex pentagon counter-clockwise:
//       its edges, started at the right vertex, have increasing angles in one full turn, and every closed walk with
//       increasing angles is such a polygon. So process the n (n - 1) directed pairs by angle and keep
//       dp[v][k][s] = number of chains s -> ... -> v with k edges so far. The answer is the sum of dp[s][5][s].
// Limits: 5 <= n <= 300, |x|, |y| <= 1e6, no three points collinear; 4 s, 256 MB.
//         O(K n^3) time (K = 5: 1.3e8 additions), O(K n^2) memory.

#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

const int K = 5;  // the number of vertices of the polygon

struct Pt {
    ll x, y;
};
Pt operator-(const Pt &a, const Pt &b) { return {a.x - b.x, a.y - b.y}; }
ll cross(const Pt &u, const Pt &v) { return u.x * v.y - u.y * v.x; }
bool upper(const Pt &u) { return u.y > 0 || (u.y == 0 && u.x > 0); }

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Pt> p(n);
    for (auto &q : p) scanf("%lld %lld", &q.x, &q.y);

    vector<pair<int, int>> ev;  // directed pairs u -> v
    for (int u = 0; u < n; ++u)
        for (int v = 0; v < n; ++v)
            if (u != v) ev.push_back({u, v});
    sort(ev.begin(), ev.end(), [&](const pair<int, int> &e, const pair<int, int> &f) {
        Pt a = p[e.second] - p[e.first], b = p[f.second] - p[f.first];
        if (upper(a) != upper(b)) return upper(a);
        return cross(a, b) > 0;  // equal directions: no common point, so their order does not matter
    });

    vector<vector<vector<ll>>> dp(n, vector<vector<ll>>(K + 1, vector<ll>(n, 0)));
    for (int s = 0; s < n; ++s) dp[s][0][s] = 1;
    for (auto [u, v] : ev)
        for (int k = 0; k < K; ++k) {
            const ll *from = dp[u][k].data();
            ll *to = dp[v][k + 1].data();
            for (int s = 0; s < n; ++s) to[s] += from[s];
        }
    ll ans = 0;
    for (int s = 0; s < n; ++s) ans += dp[s][K][s];
    printf("%lld\n", ans);
    return 0;
}
