// Brute force for Luogu P2521: for every query, build the upper chain of the protected cities from scratch by gift
// wrapping: from the current city go to the city with the largest slope (the farthest one on ties). O(q m^2).
#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

int main() {
    long long n, cx, cy;
    int m, q;
    if (scanf("%lld %lld %lld %d", &n, &cx, &cy, &m) != 4) return 0;
    vector<pair<long long, long long>> p(m + 1);
    vector<bool> alive(m + 1, true);
    p[0] = {cx, cy};
    for (int i = 1; i <= m; ++i) scanf("%lld %lld", &p[i].first, &p[i].second);
    p.push_back({n, 0}), alive.push_back(true);
    scanf("%d", &q);
    while (q--) {
        int t, u;
        scanf("%d", &t);
        if (t == 1) {
            scanf("%d", &u);
            alive[u] = false;
            continue;
        }
        long long x = 0, y = 0;
        double total = 0;
        while (x < n) {
            long long bx = -1, by = 0;
            for (size_t i = 0; i < p.size(); ++i) {
                if (!alive[i] || p[i].first <= x) continue;
                if (bx < 0) {
                    bx = p[i].first, by = p[i].second;
                    continue;
                }
                long long c = (bx - x) * (p[i].second - y) - (by - y) * (p[i].first - x);
                if (c > 0 || (c == 0 && p[i].first > bx)) bx = p[i].first, by = p[i].second;
            }
            total += hypot((double)(bx - x), (double)(by - y));
            x = bx, y = by;
        }
        printf("%.9f\n", total);
    }
    return 0;
}
