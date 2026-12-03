// Stress test: binom_exact against an exact Pascal triangle in __int128; pascal_mod against it modulo m.
#define main template_demo_main
#include "binomial-exact-pascal.cpp"
#undef main

#include <cassert>
#include <climits>

int main() {
    // Exact Pascal triangle up to n = 70 in unsigned __int128 (C(70, 35) < 2^67).
    static unsigned __int128 P[71][71];
    for (int n = 0; n <= 70; ++n) {
        P[n][0] = P[n][n] = 1;
        for (int k = 1; k < n; ++k) P[n][k] = P[n - 1][k - 1] + P[n - 1][k];
    }
    for (int n = 0; n <= 67; ++n)
        for (int k = -1; k <= n + 1; ++k) {
            unsigned __int128 want = (k < 0 || k > n) ? 0 : P[n][k];
            assert((unsigned __int128)binom_exact(n, k) == want);
        }
    // The boundaries the page prints.
    assert(binom_exact(66, 33) == 7219428434016265740ULL && binom_exact(66, 33) <= (unsigned long long)LLONG_MAX);
    assert(binom_exact(67, 33) == 14226520737620288370ULL && binom_exact(67, 33) > (unsigned long long)LLONG_MAX);
    assert(P[68][34] > (unsigned __int128)ULLONG_MAX);   // C(68, 34) does not fit in 64 bits
    // Plain 64-bit res * (n - k + i) / i overflows first at n = 62 (k = 28), although C(62, 28) fits.
    {
        int first_n = -1, first_k = -1;
        for (int n = 0; n <= 66 && first_n < 0; ++n)
            for (int k = 0; k <= n && first_n < 0; ++k) {
                unsigned __int128 r = 1;
                for (int i = 1; i <= k; ++i) {
                    if (r * (n - k + i) > (unsigned __int128)LLONG_MAX) { first_n = n, first_k = k; break; }
                    r = r * (n - k + i) / i;
                }
            }
        assert(first_n == 62 && first_k == 28 && P[62][28] <= (unsigned __int128)LLONG_MAX);
    }
    // pascal_mod against the exact triangle, several moduli (also composite and 1).
    for (int mod : {1, 2, 6, 10, 12, 1000000000, 2147483647}) {
        auto C = pascal_mod(70, mod);
        for (int n = 0; n <= 70; ++n) {
            assert((int)C[n].size() == n + 1);
            for (int k = 0; k <= n; ++k) assert((unsigned __int128)C[n][k] == P[n][k] % mod);
        }
    }
    auto big = pascal_mod(2000, 1000000007);   // a larger triangle: symmetry and the row sums 2^n
    for (int n = 0; n <= 2000; ++n) {
        long long sum = 0;
        for (int k = 0; k <= n; ++k) {
            assert(big[n][k] == big[n][n - k]);
            sum = (sum + big[n][k]) % 1000000007;
        }
        long long pw = 1;
        for (int i = 0; i < n; ++i) pw = pw * 2 % 1000000007;
        assert(sum == pw);
    }
    cout << "binomial-exact-pascal: OK\n";
    return 0;
}
