// Problem: 2318 - TOYS
// Judge: POJ
// Source URL: http://poj.org/problem?id=2318
// Topic: geometry, point location in an ordered partition (binary search with an orientation test)
// Idea: the partitions are sorted from left to right and do not cross, so "the toy is right of partition i" is true for a prefix
//       of them. Binary search the length of that prefix: it is the number of the bin.
// Limits: several cases, 1 <= n, m <= 5000; 2 s, 64 MB. O((n + m) log n) per case, O(n) memory.

#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;

int main() {
    int n, m;
    bool first = true;
    while (scanf("%d", &n) == 1 && n != 0) {
        ll x1, y1, x2, y2;
        if (scanf("%d %lld %lld %lld %lld", &m, &x1, &y1, &x2, &y2) != 5) return 0;
        vector<ll> up(n), low(n);
        for (int i = 0; i < n; ++i) scanf("%lld %lld", &up[i], &low[i]);
        vector<int> cnt(n + 1, 0);
        for (int j = 0; j < m; ++j) {
            ll x, y;
            scanf("%lld %lld", &x, &y);
            int lo = 0, hi = n;  // partitions before lo are left of the toy, partitions from hi on are right of it
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                // from the lower end (low, y2) to the upper end (up, y1): the toy is on the right when the cross product is < 0
                ll c = (up[mid] - low[mid]) * (y - y2) - (y1 - y2) * (x - low[mid]);
                if (c < 0) lo = mid + 1;
                else hi = mid;
            }
            ++cnt[lo];
        }
        if (!first) printf("\n");
        first = false;
        for (int i = 0; i <= n; ++i) printf("%d: %d\n", i, cnt[i]);
    }
    return 0;
}
