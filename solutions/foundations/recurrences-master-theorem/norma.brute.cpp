// Brute force for VNOJ NORMA: every subarray [i, j] with a running min and max. O(n^2).
#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n);
    for (auto &x : a) scanf("%lld", &x);
    const long long MOD = 1000000000;
    long long answer = 0;
    for (int i = 0; i < n; ++i) {
        long long mn = a[i], mx = a[i];
        for (int j = i; j < n; ++j) {
            mn = min(mn, a[j]);
            mx = max(mx, a[j]);
            answer = (answer + mn * mx % MOD * (j - i + 1)) % MOD;
        }
    }
    printf("%lld\n", answer);
    return 0;
}
