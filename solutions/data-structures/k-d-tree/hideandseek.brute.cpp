// Brute force for Luogu P2479, O(N^2): both distances of every point by a full scan.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    long long ans = -1;
    for (int i = 0; i < n; ++i) {
        long long lo = -1, hi = 0;
        for (int j = 0; j < n; ++j) {
            if (j == i) continue;
            long long d = llabs(x[i] - x[j]) + llabs(y[i] - y[j]);
            if (lo < 0 || d < lo) lo = d;
            hi = max(hi, d);
        }
        if (ans < 0 || hi - lo < ans) ans = hi - lo;
    }
    printf("%lld\n", ans);
    return 0;
}
