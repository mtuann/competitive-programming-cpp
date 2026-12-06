// Problem: Lucky Tickets (Codeforces 1096G)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1096/G
// Topic: Polynomial / formal power series (https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/)
// Idea (variant): no NTT. Divide D(x) = sum x^(d_i) by x^t (t = smallest digit) so that E(0) = 1; the shift does not
// change the multiset of coefficients. P = E^m (m = n/2) satisfies E P' = m E' P; comparing the coefficients of x^(j-1):
//   j p_j = sum_{i=1..min(j, 9)} e_i (m i - (j - i)) p_(j-i),   p_0 = 1,
// so every coefficient costs at most 9 terms. The answer is sum_j p_j^2. O(9 m * 9) time, O(9 m) memory.

#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 998244353;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<int> digits(k);
    int t = 9;
    for (int& d : digits) cin >> d, t = min(t, d);
    vector<long long> e(10, 0);                                    // E = D / x^t, e[0] = 1
    int deg = 0;
    for (int d : digits) e[d - t] = 1, deg = max(deg, d - t);
    long long m = n / 2;
    int len = (int)(deg * m) + 1;                                  // deg E^m = deg * m
    vector<long long> inv(len + 1, 1);                             // inv[j] = j^(-1) mod MOD
    for (int j = 2; j <= len; ++j) inv[j] = (MOD - (MOD / j) * inv[MOD % j] % MOD) % MOD;
    vector<long long> p(len, 0);
    p[0] = 1;
    for (int j = 1; j < len; ++j) {
        long long s = 0;
        for (int i = 1; i <= deg && i <= j; ++i) {
            if (!e[i]) continue;
            long long coef = ((m % MOD) * i - (j - i)) % MOD;
            if (coef < 0) coef += MOD;
            s = (s + coef * p[j - i]) % MOD;
        }
        p[j] = s * inv[j] % MOD;
    }
    long long ans = 0;
    for (int j = 0; j < len; ++j) ans = (ans + p[j] * p[j]) % MOD;
    cout << ans << '\n';
    return 0;
}
