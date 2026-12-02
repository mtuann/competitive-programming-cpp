// Problem: Factory Machines
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1620
// Topic: binary search on the answer, monotone feasibility
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/binary-search/
// Idea: good(t) = "in t seconds the machines make at least m products" is monotone in t.
// Keep l bad and r good; the answer is the first good t.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long m;  // number of products to make
    cin >> n >> m;
    vector<long long> k(n);
    long long fastest = 0;
    for (int i = 0; i < n; ++i) {
        cin >> k[i];
        if (i == 0 || k[i] < fastest) fastest = k[i];
    }

    // good(t): can the machines make m products in t seconds?
    auto good = [&](long long t) {
        long long made = 0;
        for (long long ki : k) {
            made += t / ki;
            if (made >= m) return true;  // stop early: the sum never overflows
        }
        return false;
    };

    long long l = 0;             // bad: nothing is made in 0 seconds (m >= 1)
    long long r = fastest * m;   // good: the fastest machine alone makes m products; <= 1e18
    while (r - l > 1) {
        long long mid = l + (r - l) / 2;
        if (good(mid)) {
            r = mid;
        } else {
            l = mid;
        }
    }
    cout << r << '\n';  // first good time
    return 0;
}
