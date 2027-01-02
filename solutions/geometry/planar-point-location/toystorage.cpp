// Problem: 2398 - Toy Storage
// Judge: POJ
// Source URL: http://poj.org/problem?id=2398
// Topic: geometry, point location in an ordered partition (binary search with an orientation test)
// Idea: sort the partitions by their upper ends (they do not cross, so the lower ends are then sorted too), binary search the bin of
//       each toy, then count how many bins hold t toys.
// Limits: several cases, 1 <= n, m <= 1000; 1 s, 64 MB. O((n + m) log n) per case, O(n + m) memory.

#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

int main() {
    int n, m;
    while (scanf("%d", &n) == 1 && n != 0) {
        ll x1, y1, x2, y2;
        if (scanf("%d %lld %lld %lld %lld", &m, &x1, &y1, &x2, &y2) != 5) return 0;
        vector<pair<ll, ll>> part(n);  // {x of the upper end, x of the lower end}
        for (auto &[u, l] : part) scanf("%lld %lld", &u, &l);
        sort(part.begin(), part.end());
        vector<int> cnt(n + 1, 0);
        for (int j = 0; j < m; ++j) {
            ll x, y;
            scanf("%lld %lld", &x, &y);
            int lo = 0, hi = n;  // partitions before lo are left of the toy, partitions from hi on are right of it
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                auto [up, low] = part[mid];
                // from the lower end (low, y2) to the upper end (up, y1): the toy is on the right when the cross product is < 0
                ll c = (up - low) * (y - y2) - (y1 - y2) * (x - low);
                if (c < 0) lo = mid + 1;
                else hi = mid;
            }
            ++cnt[lo];
        }
        vector<int> bins(m + 1, 0);
        for (int c : cnt) ++bins[c];
        printf("Box\n");
        for (int t = 1; t <= m; ++t)
            if (bins[t]) printf("%d: %d\n", t, bins[t]);
    }
    return 0;
}
