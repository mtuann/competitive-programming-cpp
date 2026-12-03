// Problem: Chinese Remainder Theorem (non-relatively prime moduli)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/generalchineseremainder
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/chinese-remainder/generalchineseremainder/
// Limits: T <= 1000, 1 <= n, m <= 1e9, 0 <= a < n, 0 <= b < m. Output "x K" with K = lcm(n, m), 0 <= x < K,
// or "no solution". merge_congruence is the one from templates/math/chinese-remainder.cpp.

#include <iostream>

using namespace std;

struct CRTResult {
    bool ok;      // false: the system has no solution
    long long a;  // the solutions are exactly x ≡ a (mod m), 0 <= a < m
    long long m;
};

long long norm_mod(long long x, long long mod) {
    x %= mod;
    if (x < 0) x += mod;
    return x;
}

long long ext_gcd(long long a, long long b, long long& x, long long& y) {
    if (b == 0) {
        x = 1;
        y = 0;
        return a;
    }
    long long x1 = 0, y1 = 0;
    long long g = ext_gcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - (a / b) * y1;
    return g;
}

// x ≡ a1 (mod m1) and x ≡ a2 (mod m2)  ->  x ≡ a (mod lcm(m1, m2)), or ok = false.
CRTResult merge_congruence(long long a1, long long m1, long long a2, long long m2) {
    a1 = norm_mod(a1, m1);
    a2 = norm_mod(a2, m2);
    long long p = 0, q = 0;
    long long g = ext_gcd(m1, m2, p, q);  // m1·p + m2·q = g
    long long diff = a2 - a1;
    if (diff % g != 0) return {false, 0, 0};  // the gcd-consistency check
    long long mod = m2 / g;
    // x = a1 + m1·t with m1·t ≡ diff (mod m2)  <=>  (m1/g)·t ≡ diff/g (mod m2/g); p inverts m1/g.
    long long t = (long long)((__int128)(diff / g) * norm_mod(p, mod) % mod);
    t = norm_mod(t, mod);
    long long lcm = (long long)((__int128)(m1 / g) * m2);
    long long a = (long long)((__int128)a1 + (__int128)m1 * t);  // 0 <= a1 + m1·t < m1·(m2/g) = lcm
    return {true, a, lcm};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        long long a, n, b, m;
        cin >> a >> n >> b >> m;
        CRTResult ans = merge_congruence(a, n, b, m);
        if (!ans.ok) {
            cout << "no solution\n";
        } else {
            cout << ans.a << ' ' << ans.m << '\n';
        }
    }
    return 0;
}
