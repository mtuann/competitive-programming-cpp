// Problem: Monster Game I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2084
// Topic: convex hull trick, monotone deque
// Idea: dp[i] = minimum time when monster i is the last one killed so far = min over the previous kill j (or the
//   start, skill factor x, time 0) of dp[j] + f_j * s_i. Each kill j is the line y = f_j * X + dp[j], queried at
//   X = s_i. The slopes x >= f_1 >= ... >= f_n are non-increasing and the queries s_1 <= ... <= s_n non-decreasing,
//   so a deque keeps the lower envelope in amortized O(1). Monster n must be killed: print dp[n].
// Values: dp[i] <= x * s_i <= 1e12 (kill monster i straight from the start), so the hull test multiplies at most
//   1e12 * 1e6 = 1e18 < 9.2e18; __int128 keeps it safe for any CHT, where intercepts reach 1e18.

#include <deque>
#include <iostream>
#include <vector>

using namespace std;

struct Line {
    long long m, b;
    long long eval(long long x) const { return m * x + b; }
};

bool useless(const Line &a, const Line &b, const Line &c) {
    return (__int128)(c.b - a.b) * (a.m - b.m) <= (__int128)(b.b - a.b) * (a.m - c.m);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long x;
    cin >> n >> x;
    vector<long long> s(n + 1), f(n + 1);
    for (int i = 1; i <= n; ++i) cin >> s[i];
    for (int i = 1; i <= n; ++i) cin >> f[i];

    deque<Line> hull{{x, 0}};
    long long dp = 0;
    for (int i = 1; i <= n; ++i) {
        while (hull.size() >= 2 && hull[1].eval(s[i]) <= hull[0].eval(s[i])) hull.pop_front();
        dp = hull.front().eval(s[i]);
        Line l{f[i], dp};
        if (hull.back().m == l.m) {
            if (hull.back().b <= l.b) continue;
            hull.pop_back();
        }
        while (hull.size() >= 2 && useless(hull[hull.size() - 2], hull.back(), l)) hull.pop_back();
        hull.push_back(l);
    }
    cout << dp << '\n';
    return 0;
}
