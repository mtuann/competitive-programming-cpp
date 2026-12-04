// Brute force for Luogu P6192: try every vertex set that contains the terminals (n <= 16); the cheapest tree on a
// fixed vertex set is the MST of the induced subgraph (Kruskal), if that subgraph is connected.
#include <algorithm>
#include <climits>
#include <cstdio>
#include <numeric>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    vector<tuple<int, int, int>> e(m);
    for (auto& [w, u, v] : e) scanf("%d %d %d", &u, &v, &w);
    sort(e.begin(), e.end());
    int need = 0;
    for (int i = 0; i < k; ++i) {
        int t;
        scanf("%d", &t);
        need |= 1 << (t - 1);
    }
    long long best = LLONG_MAX;
    vector<int> p(n + 1);
    for (int mask = 0; mask < 1 << n; ++mask) {
        if ((mask & need) != need) continue;
        iota(p.begin(), p.end(), 0);
        auto find = [&](int x) { while (p[x] != x) x = p[x] = p[p[x]]; return x; };
        long long cost = 0;
        int comps = __builtin_popcount(mask);
        for (auto [w, u, v] : e)
            if ((mask >> (u - 1) & 1) && (mask >> (v - 1) & 1) && find(u) != find(v)) p[find(u)] = find(v), cost += w, --comps;
        if (comps == 1) best = min(best, cost);
    }
    printf("%lld\n", best);
    return 0;
}
