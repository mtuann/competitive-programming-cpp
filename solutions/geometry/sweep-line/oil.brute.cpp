// Brute force for Oil (ICPC WF 2016 G): try every candidate line and add the widths of the deposits it touches.
// Candidates: the line through any two endpoints of deposits at different heights, and the vertical line through
// every endpoint. Some optimal line is among them: slide it left until it passes through the left end of a
// deposit it hits, then turn it about that point until it meets another endpoint of a deposit it hits (or keep it
// vertical when it hits only that deposit). O(n^3), exact integers.
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;
typedef long long ll;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<ll> lo(n), hi(n), y(n);
    for (int i = 0; i < n; ++i) {
        scanf("%lld %lld %lld", &lo[i], &hi[i], &y[i]);
        if (lo[i] > hi[i]) swap(lo[i], hi[i]);
    }
    vector<ll> px, py;
    for (int i = 0; i < n; ++i) px.push_back(lo[i]), py.push_back(y[i]), px.push_back(hi[i]), py.push_back(y[i]);
    int m = 2 * n;
    // total width touched by the line through (ax, ay) with direction (dx, dy), dy > 0
    auto eval = [&](ll ax, ll ay, ll dx, ll dy) {
        ll s = 0;
        for (int j = 0; j < n; ++j) {
            // the line meets height y[j] at x = ax + (y[j] - ay) * dx / dy; test lo <= x <= hi times dy > 0
            ll num = ax * dy + (y[j] - ay) * dx;
            if (lo[j] * dy <= num && num <= hi[j] * dy) s += hi[j] - lo[j];
        }
        return s;
    };
    ll best = 0;
    for (int a = 0; a < m; ++a) {
        best = max(best, eval(px[a], py[a], 0, 1));
        for (int b = 0; b < m; ++b) {
            if (py[b] <= py[a]) continue;
            best = max(best, eval(px[a], py[a], px[b] - px[a], py[b] - py[a]));
        }
    }
    printf("%lld\n", best);
    return 0;
}
