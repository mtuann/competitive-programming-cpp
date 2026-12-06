// Problem: [HNOI2004] 树的计数 (counting trees with given degrees)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2290
// Topic: trees, Prüfer code, product of binomial coefficients (variant of the prime-exponent solution)
// Idea: build the Prüfer code (length n - 2) vertex by vertex: vertex i takes k_i = d_i - 1 of the r positions still
// free, in C(r, k_i) ways, so the answer is the product of C(r_i, k_i). Every factor is >= 1, so every factor and
// every partial product is at most the answer (<= 10^17 by the statement). C(r, k) is built as
// C(r, j + 1) = C(r, j) * (r - j) / (j + 1) with k replaced by min(k, r - k), so every intermediate C(r, j) <= C(r, k)
// and the product before the exact division is below 150 * 10^17 < 2^127: unsigned __int128 is enough.
// Same checks as the main solution: n = 1, a degree 0, the sum of d_i - 1 against n - 2.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> d(n);
    for (long long& x : d) cin >> x;
    if (n == 1) {
        cout << (d[0] == 0 ? 1 : 0) << '\n';
        return 0;
    }
    long long total = 0;
    for (long long x : d) {
        if (x < 1) {
            cout << 0 << '\n';
            return 0;
        }
        total += x - 1;
    }
    if (total != n - 2) {
        cout << 0 << '\n';
        return 0;
    }
    unsigned __int128 ans = 1;
    long long r = n - 2;  // free positions left in the Prüfer code
    for (long long x : d) {
        long long k = x - 1;
        long long kk = k < r - k ? k : r - k;
        unsigned __int128 c = 1;  // C(r, j) for j = 0..kk
        for (long long j = 0; j < kk; ++j) c = c * (unsigned __int128)(r - j) / (unsigned __int128)(j + 1);
        ans *= c;
        r -= k;
    }
    cout << (unsigned long long)ans << '\n';
    return 0;
}
