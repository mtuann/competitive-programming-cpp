// Brute force for VNOJ VOTELPH (Ba Na): for every query and every parabola, evaluate the parabola at
// its vertex clipped into [L, R] (a < 0, so that is its maximum on the segment), take the largest
// value over all parabolas and add 1. O(N * Q) in long double: small inputs only.
#include <algorithm>
#include <cstdio>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long double> a(n), b(n), c(n);
    for (int i = 0; i < n; ++i) cin >> a[i] >> b[i] >> c[i];
    while (q--) {
        long double l, r;
        cin >> l >> r;
        long double best = -1e30L;
        for (int i = 0; i < n; ++i) {
            long double x = min(max(-b[i] / (2 * a[i]), l), r);
            best = max(best, a[i] * x * x + b[i] * x + c[i]);
        }
        printf("%.6f\n", (double)(best + 1));
    }
    return 0;
}
