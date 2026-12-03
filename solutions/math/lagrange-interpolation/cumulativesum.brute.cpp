// Brute force for AtCoder ABC 208 F Cumulative Sum: fill the table f(n, m) for n = 0..N, m = 0..M
// by its definition, modulo 1e9+7 (O(N M + N log K)); only for small N (the small and edge inputs).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1'000'000'007;
    long long N, M, K;
    cin >> N >> M >> K;
    vector<vector<long long>> f(N + 1, vector<long long>(M + 1, 0));
    for (long long n = 1; n <= N; ++n)
        for (long long m = 0; m <= M; ++m) {
            if (m == 0) {
                long long r = 1, b = n % MOD, e = K;
                for (; e > 0; e >>= 1, b = b * b % MOD)
                    if (e & 1) r = r * b % MOD;
                f[n][m] = r;
            } else {
                f[n][m] = (f[n - 1][m] + f[n][m - 1]) % MOD;
            }
        }
    cout << f[N][M] << '\n';
}
