// Template: square root modulo a prime: Euler's criterion + Tonelli-Shanks
// Signal: "find x with x^2 = a (mod p)" or "-1 if none", p prime; sqrt(5) or sqrt(d) inside a formula mod p.
// Assumes: p prime, 2 <= p < 2^62 (products through __int128); a any integer (reduced mod p first).
//          No arrays. Returns the smaller root min(r, p - r) in [0, p), or -1 when a is a non-residue.
// Exposes: pow_mod(a, e, p), euler_criterion(a, p) (1, p - 1, or 0 for a = 0), sqrt_mod(a, p).
// Complexity: O(log p) for the criterion, O(s^2 + log p) multiplications for Tonelli-Shanks where
//             p - 1 = q * 2^s (s <= 61), plus the search for a non-residue (a few tries); O(1) memory.
// Main trap: running Tonelli-Shanks on a non-residue (it never ends), forgetting a = 0 or p = 2,
//            a composite modulus, or 64-bit products for p > 3e9.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/modular-square-root-discrete-root/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/modular-square-root-discrete-root/sqrtmod/

#include <algorithm>
#include <iostream>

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
    // 6^2 = 36 = 10 (mod 13); 4^2 = 16 = 5 (mod 11); 3 is not a square mod 7; 13^2 = 169 = 5 (mod 41).
    cout << sqrt_mod(10, 13) << ' ' << sqrt_mod(5, 11) << ' ' << sqrt_mod(3, 7) << ' ' << sqrt_mod(5, 41) << '\n';
    return 0;
}
