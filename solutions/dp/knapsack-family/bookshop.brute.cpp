// Brute force for CSES 1158 Book Shop: try every subset of the books (n <= 20).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, x;
    cin >> n >> x;
    vector<long long> h(n), s(n);
    for (auto &a : h) cin >> a;
    for (auto &a : s) cin >> a;
    long long best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        long long cost = 0, pages = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) cost += h[i], pages += s[i];
        if (cost <= x) best = max(best, pages);
    }
    cout << best << '\n';
    return 0;
}
