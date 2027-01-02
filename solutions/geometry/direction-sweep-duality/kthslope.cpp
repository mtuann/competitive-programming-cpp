// Problem: P4479 [BJWC2018] 第k大斜率 (k-th largest slope)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4479
// Topic: geometry, slope selection by duality: counting crossings of dual lines = counting inversions
// Idea: point (x, y) becomes the line t -> x t - y. The lines of two points with x_i < x_j cross at t = slope(i, j), so
//       slope >= m exactly when they have not crossed before t = m: x_i m - y_i >= x_j m - y_j. For a fixed m this is
//       a count of inversions, O(n log n). Binary search the largest integer m with at least k slopes >= m.
// Limits: 1 <= n <= 1e5, |x|, |y| <= 1e8, points distinct, k at most the number of pairs with different x (at least 1);
//         1 s, 250 MB. O(n log n log(4e8)) time, O(n) memory.
// Overflow: |x m - y| <= 1e8 * 2e8 + 1e8 < 2.1e16; the number of pairs is below 5e9.

#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

int n;
ll k;
vector<pair<ll, ll>> p;
vector<ll> h, tmp;

// Pairs l <= i < j < r (by position) with h[i] >= h[j]; sorts h[l, r).
ll inversions(int l, int r) {
    if (r - l < 2) return 0;
    int mid = (l + r) / 2;
    ll c = inversions(l, mid) + inversions(mid, r);
    int i = l, t = l;
    for (int j = mid; j < r; ++j) {
        while (i < mid && h[i] < h[j]) tmp[t++] = h[i++];
        c += mid - i;
        tmp[t++] = h[j];
    }
    while (i < mid) tmp[t++] = h[i++];
    copy(tmp.begin() + l, tmp.begin() + r, h.begin() + l);
    return c;
}

// Pairs with x_i < x_j and slope >= m. Equal x: y descending, so h increases and the pair is not counted.
ll count_at_least(ll m) {
    for (int i = 0; i < n; ++i) h[i] = p[i].first * m - p[i].second;
    return inversions(0, n);
}

int main() {
    if (scanf("%d %lld", &n, &k) != 2) return 0;
    p.resize(n), h.resize(n), tmp.resize(n);
    for (auto &[x, y] : p) scanf("%lld %lld", &x, &y);
    sort(p.begin(), p.end(), [](const pair<ll, ll> &a, const pair<ll, ll> &b) {
        return a.first != b.first ? a.first < b.first : a.second > b.second;
    });
    ll lo = -200000000, hi = 200000001;  // count(lo) >= k, count(hi) = 0 < k: every slope lies in [-2e8, 2e8]
    while (hi - lo > 1) {
        ll mid = lo + (hi - lo) / 2;
        (count_at_least(mid) >= k ? lo : hi) = mid;
    }
    printf("%lld\n", lo);
    return 0;
}
