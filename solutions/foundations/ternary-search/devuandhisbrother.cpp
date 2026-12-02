// Problem: Devu and his Brother
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/439/D
// Topic: ternary search on a convex cost function
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/ternary-search/
// Idea: fix the meeting value x; raising every a_i < x and lowering every b_i > x costs
// f(x) = sum max(0, x - a_i) + sum max(0, b_i - x). Each term is convex, so f is convex:
// ternary search finds its minimum on [1, max value].

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<long long> a(n), b(m);
    long long hi = 1;
    for (auto &x : a) cin >> x, hi = max(hi, x);
    for (auto &x : b) cin >> x, hi = max(hi, x);

    auto f = [&](long long x) {  // operations needed so that min(a) >= x >= max(b)
        long long cost = 0;      // up to 2e5 * 1e9 = 2e14: long long
        for (long long v : a)
            if (v < x) cost += x - v;
        for (long long v : b)
            if (v > x) cost += v - x;
        return cost;
    };

    long long lo = 1;  // no value is below 1 or above hi, so a best x lies in [1, hi]
    while (hi - lo > 2) {
        long long m1 = lo + (hi - lo) / 3;
        long long m2 = hi - (hi - lo) / 3;
        if (f(m1) < f(m2)) {
            hi = m2 - 1;
        } else {
            lo = m1 + 1;
        }
    }
    long long best = f(lo);
    for (long long x = lo + 1; x <= hi; ++x) best = min(best, f(x));
    cout << best << '\n';
    return 0;
}
