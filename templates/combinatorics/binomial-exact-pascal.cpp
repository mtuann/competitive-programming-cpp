// Template: exact binomial coefficients and Pascal's triangle modulo any m
// Signal: C(n, k) as an exact integer (n <= 67), or many C(n, k) modulo a number that is not prime
//         (or not known to be) with small n.
// Assumes: binom_exact: 0 <= n <= 67 (C(67, 33) < 2^64 <= C(68, 34)); GCC/Clang __int128.
//          pascal_mod: 0 <= N, 1 <= mod <= 2^31 - 1; rows indexed by the value, C[n][k] for 0 <= k <= n <= N
//          (jagged: row n has n + 1 entries).
// Exposes: binom_exact(n, k), pascal_mod(N, mod).
// Complexity: binom_exact O(min(k, n - k)) time, O(1) memory;
//             pascal_mod O(N^2) time and 4 * (N + 1)(N + 2) / 2 bytes (about 50 MB for N = 5000).
// Main trap: res * (n - k + i) / i in plain 64 bits overflows from n = 62 although C(62, k) itself fits.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/counting-basics/

#include <iostream>
#include <vector>

using namespace std;

unsigned long long binom_exact(int n, int k) {
    if (k < 0 || k > n) return 0;
    if (k > n - k) k = n - k;
    unsigned long long res = 1;                       // after step i: res = C(n - k + i, i)
    for (int i = 1; i <= k; ++i)
        res = (unsigned long long)((unsigned __int128)res * (n - k + i) / i);   // exact division
    return res;
}

vector<vector<int>> pascal_mod(int N, int mod) {
    vector<vector<int>> C(N + 1);
    for (int n = 0; n <= N; ++n) {
        C[n].assign(n + 1, 1 % mod);
        for (int k = 1; k < n; ++k)   // the sum of two values below 2^31 needs long long
            C[n][k] = (int)(((long long)C[n - 1][k - 1] + C[n - 1][k]) % mod);
    }
    return C;
}

int main() {
    cout << binom_exact(66, 33) << '\n';                  // 7219428434016265740
    auto C = pascal_mod(6, 10);
    cout << C[6][3] << '\n';                              // 20 mod 10 = 0
    return 0;
}
