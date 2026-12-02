// Template: modular arithmetic helpers
// Signal: answer "modulo 1e9+7", powers a^e, division under a prime modulus, or products modulo a 64-bit m.
// Assumes: MOD is prime (mod_inv uses Fermat); e >= 0; 0^0 = 1. mul_mod / pow_mod: 1 <= m < 2^63, GCC/Clang __int128; no arrays or ranges.
// Exposes: norm(x), mod_pow(a, e), mod_inv(a) under the fixed MOD; mul_mod(a, b, m), pow_mod(a, e, m) for any m.
// Complexity: O(log e) for the powers, O(log MOD) for mod_inv.
// Main trap: copying the helpers into a composite-modulus problem and trusting Fermat anyway
//            (use inverse_mod from extended-gcd-diophantine.cpp there).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/modular-arithmetic/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/modular-arithmetic/exponentiation/

#include <iostream>

using namespace std;

const long long MOD = 1000000007LL;

// x reduced into [0, MOD), also for negative x.
long long norm(long long x) {
    x %= MOD;
    return x < 0 ? x + MOD : x;
}

// a^e mod MOD. Products of two values below MOD < 3.03e9 fit in long long.
long long mod_pow(long long a, long long e) {
    long long result = 1 % MOD;
    a = norm(a);
    while (e > 0) {
        if (e & 1) result = result * a % MOD;
        a = a * a % MOD;
        e >>= 1;
    }
    return result;
}

// Inverse of a modulo the prime MOD (Fermat: a^(MOD-2)); a % MOD must not be 0.
long long mod_inv(long long a) {
    return mod_pow(a, MOD - 2);
}

// a * b mod m for 0 <= a, b < m < 2^63, through a 128-bit product.
long long mul_mod(long long a, long long b, long long m) {
    return (long long)((__int128)a * b % m);
}

// a^e mod m for any modulus 1 <= m < 2^63.
long long pow_mod(long long a, long long e, long long m) {
    long long result = 1 % m;
    a %= m;
    if (a < 0) a += m;
    while (e > 0) {
        if (e & 1) result = mul_mod(result, a, m);
        a = mul_mod(a, a, m);
        e >>= 1;
    }
    return result;
}

int main() {
    cout << mod_pow(2, 10) << ' ' << mod_inv(5) << ' ' << norm(-1) << '\n';
    cout << pow_mod(3, 13, 17) << ' ' << pow_mod(2, 0, 1) << '\n';
    return 0;
}
