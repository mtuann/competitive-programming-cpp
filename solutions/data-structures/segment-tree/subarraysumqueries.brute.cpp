// Brute force for CSES 1190: after each set, try every subarray a[l..r] (and the empty one, sum 0). O(n^2) per set.
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
    for (int i = 0; i < m; ++i) {
        int k;
        long long x;
        scanf("%d %lld", &k, &x);
        a[k] = x;
        long long best = 0;
        for (int l = 1; l <= n; ++l) {
            long long s = 0;
            for (int r = l; r <= n; ++r) {
                s += a[r];
                if (s > best) best = s;
            }
        }
        printf("%lld\n", best);
    }
    return 0;
}
