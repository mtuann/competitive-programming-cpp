// Brute force for CSES Prime Multiples.
// n <= 2e6: test every x in [1, n] directly.
// larger n: the plain inclusion-exclusion sum with products in __int128, clamped to n + 1 (a product above n
// contributes 0); no early exit, no long long arithmetic on products.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    long long n;
    int k;
    cin >> n >> k;
    vector<long long> a(k);
    for (auto& x : a) cin >> x;
    if (n <= 2000000) {
        long long count = 0;
        for (long long x = 1; x <= n; ++x) {
            bool hit = false;
            for (long long p : a) hit = hit || x % p == 0;
            count += hit;
        }
        cout << count << '\n';
        return 0;
    }
    __int128 total = 0;
    for (int mask = 1; mask < (1 << k); ++mask) {
        __int128 prod = 1;
        int bits = 0;
        for (int i = 0; i < k; ++i)
            if (mask >> i & 1) {
                ++bits;
                prod *= a[i];                       // < (n + 1) · 1e18 < 2^127
                if (prod > n) prod = (__int128)n + 1;
            }
        __int128 term = n / prod;
        total += bits % 2 ? term : -term;
    }
    cout << (long long)total << '\n';
    return 0;
}
