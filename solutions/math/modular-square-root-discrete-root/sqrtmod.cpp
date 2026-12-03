// Problem: Sqrt Mod
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/sqrt_mod
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/modular-square-root-discrete-root/sqrtmod/
// T <= 1e5 queries "Y P" with P prime, 2 <= P <= 1e9, 0 <= Y < P; print any X with X^2 = Y (mod P), or -1.
// The functions are templates/math/mod-sqrt-tonelli-shanks.cpp unchanged.

#include <algorithm>
#include <cstdio>

using namespace std;

long long mul_mod(long long a, long long b, long long p) {
    return (long long)((__int128)a * b % p);
}

long long pow_mod(long long a, long long e, long long p) {
    long long result = 1 % p;
    a %= p;
    if (a < 0) a += p;
    while (e > 0) {
        if (e & 1) result = mul_mod(result, a, p);
        a = mul_mod(a, a, p);
        e >>= 1;
    }
    return result;
}

// a^((p-1)/2) mod p for an odd prime p: 1 for a nonzero square, p - 1 for a non-square, 0 for a = 0.
long long euler_criterion(long long a, long long p) {
    return pow_mod(a, (p - 1) / 2, p);
}

long long sqrt_mod(long long a, long long p) {
    a %= p;
    if (a < 0) a += p;
    if (a == 0 || p == 2) return a;
    if (euler_criterion(a, p) != 1) return -1;
    long long q = p - 1;                          // p - 1 = q * 2^s, q odd
    int s = 0;
    while (q % 2 == 0) {
        q /= 2;
        ++s;
    }
    long long z = 2;                              // the smallest non-residue
    while (euler_criterion(z, p) != p - 1) ++z;
    int m = s;
    long long c = pow_mod(z, q, p);               // order exactly 2^m
    long long t = pow_mod(a, q, p);               // order divides 2^(m-1)
    long long r = pow_mod(a, (q + 1) / 2, p);     // invariant: r^2 = a * t
    while (t != 1) {
        int i = 0;                                // order of t is 2^i, 0 < i < m
        for (long long u = t; u != 1; u = mul_mod(u, u, p)) ++i;
        long long b = c;                          // b = c^(2^(m-i-1)), order 2^(i+1)
        for (int j = 0; j < m - i - 1; ++j) b = mul_mod(b, b, p);
        m = i;
        c = mul_mod(b, b, p);                     // order 2^i
        t = mul_mod(t, c, p);                     // order now divides 2^(i-1)
        r = mul_mod(r, b, p);
    }
    return min(r, p - r);
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long y, p;
        scanf("%lld %lld", &y, &p);
        printf("%lld\n", sqrt_mod(y, p));
    }
    return 0;
}
