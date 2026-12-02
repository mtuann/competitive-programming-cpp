// Brute force for Devu and his Brother: no convexity, no search.
// f(x) is piecewise linear and only bends at input values, so a best x is one of the input values
// (between two neighbouring values f is linear, so one of the two ends is at least as good).
// Try every input value as x and compute f(x) directly: O((n + m)^2).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> a(n), b(m), all;
    for (auto &x : a) cin >> x, all.push_back(x);
    for (auto &x : b) cin >> x, all.push_back(x);
    long long best = -1;
    for (long long x : all) {
        long long cost = 0;
        for (long long v : a) cost += max(0LL, x - v);
        for (long long v : b) cost += max(0LL, v - x);
        if (best < 0 || cost < best) best = cost;
    }
    cout << best << '\n';
    return 0;
}
