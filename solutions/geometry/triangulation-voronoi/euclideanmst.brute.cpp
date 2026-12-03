// Brute force for Euclidean MST: Prim's algorithm on the complete graph, O(N^2) time, O(N) memory.
// No geometry at all beyond the distance, so it shares nothing with the Delaunay route.

#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<ll> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    const ll INF = (ll)4e18;
    vector<ll> best(n, INF);
    vector<int> from(n, -1);
    vector<char> in(n, 0);
    if (n > 0) best[0] = 0;
    for (int it = 0; it < n; ++it) {
        int v = -1;
        for (int i = 0; i < n; ++i)
            if (!in[i] && (v < 0 || best[i] < best[v])) v = i;
        in[v] = 1;
        if (from[v] >= 0) printf("%d %d\n", from[v], v);
        for (int i = 0; i < n; ++i) {
            ll dx = x[i] - x[v], dy = y[i] - y[v], w = dx * dx + dy * dy;
            if (!in[i] && w < best[i]) best[i] = w, from[i] = v;
        }
    }
    return 0;
}
