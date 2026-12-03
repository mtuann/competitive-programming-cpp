// Brute force for Sqrt of Formal Power Series: the lowest term c x^t of A must have t even and c a square
// (or A = 0); take r0 = sqrt(c) by Cipolla's method, put g_(t/2) = r0 and solve the coefficients one at a
// time from (G^2)_(t+i) = a_(t+i), 2 r0 g_(t/2+i) = a_(t+i) - sum_(0<j<i) g_(t/2+j) g_(t/2+i-j), in O(N^2).
// Prints -1 when no root exists.
#include <iostream>
#include <vector>

using namespace std;

static const long long MOD = 998244353;
static long long pw(long long b, long long e) {
    long long r = 1;
    b %= MOD;
    for (; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

// x with x^2 = c (mod MOD) by Cipolla's method (a different algorithm from the solution's Tonelli-Shanks):
// pick u with w = u^2 - c a non-square, then x = (u + sqrt(w))^((MOD + 1) / 2) in F_p[sqrt(w)].
static long long sqrt_mod(long long c) {
    if (c == 0) return 0;
    if (pw(c, (MOD - 1) / 2) != 1) return -1;
    long long u = 0, w = 0;
    do {
        ++u;
        w = ((u * u - c) % MOD + MOD) % MOD;
    } while (pw(w, (MOD - 1) / 2) != MOD - 1);
    long long rx = 1, ry = 0, bx = u, by = 1;                          // r = 1, base = u + sqrt(w)
    for (long long e = (MOD + 1) / 2; e > 0; e >>= 1) {
        if (e & 1) {
            long long nx = (rx * bx + ry * by % MOD * w) % MOD, ny = (rx * by + ry * bx) % MOD;
            rx = nx, ry = ny;
        }
        long long nx = (bx * bx + by * by % MOD * w) % MOD, ny = 2 * bx * by % MOD;
        bx = nx, by = ny;
    }
    return rx;
}

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    int t = 0;
    while (t < n && a[t] == 0) ++t;
    if (t == n) {
        for (int i = 0; i < n; ++i) cout << 0 << (i + 1 < n ? ' ' : '\n');
        return 0;
    }
    long long r0 = t % 2 == 0 ? sqrt_mod(a[t]) : -1;
    if (r0 < 0) {
        cout << -1 << '\n';
        return 0;
    }
    int h = t / 2;
    vector<long long> g(n, 0);                                       // g = x^h (r0 + ...), (g^2)_(t + i) = a_(t + i)
    g[h] = r0;
    long long inv2r = pw(2 * r0 % MOD, MOD - 2);
    for (int i = 1; h + i < n; ++i) {
        long long target = t + i < n ? a[t + i] : 0;
        long long s = 0;
        for (int j = 1; j < i; ++j) s = (s + g[h + j] * g[h + i - j]) % MOD;
        g[h + i] = ((target - s) % MOD + MOD) % MOD * inv2r % MOD;
    }
    for (int i = 0; i < n; ++i) cout << g[i] << (i + 1 < n ? ' ' : '\n');
}
