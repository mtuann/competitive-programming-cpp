// Problem: Maximum Manhattan Distances
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3410
// Topic: geometry, Manhattan distance (rotation (x + y, x - y) to Chebyshev distance)
// Idea: |dx| + |dy| = max(|du|, |dv|) with u = x + y, v = x - y, so the largest distance among the points so far
// is max(max u - min u, max v - min v): keep four running extremes and print after every point.
// Limits: 1 <= n <= 2e5, |x|, |y| <= 1e9, points distinct; O(n). The answer reaches 4e9: long long.

#include <algorithm>
#include <climits>
#include <cstdio>
#include <string>

using namespace std;

using ll = long long;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    ll mxu = LLONG_MIN, mnu = LLONG_MAX, mxv = LLONG_MIN, mnv = LLONG_MAX;
    string out;
    for (int i = 0; i < n; ++i) {
        ll x, y;
        scanf("%lld %lld", &x, &y);
        ll u = x + y, v = x - y;
        mxu = max(mxu, u), mnu = min(mnu, u), mxv = max(mxv, v), mnv = min(mnv, v);
        out += to_string(max(mxu - mnu, mxv - mnv)) + '\n';
    }
    fputs(out.c_str(), stdout);
    return 0;
}
