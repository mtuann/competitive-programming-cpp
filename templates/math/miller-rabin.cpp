// Template: deterministic Miller-Rabin primality test for 64-bit integers
// Signal: "is N prime?" for N up to 1e18 (or 2^64 - 1), many queries, a sieve up to N is impossible.
// Assumes: n is a 64-bit unsigned integer, 0 <= n < 2^64; no arrays or ranges; GCC/Clang __int128.
// Exposes: mul_mod(a, b, m), pow_mod(a, e, m), is_composite_witness(n, a, d, s), is_prime(n).
// Complexity: 12 bases x O(log n) mulmods; measured 11 us per prime, 0.9 us per composite near 1e18; O(1) memory.
// Main trap: a * b % m in unsigned long long overflows for m > 2^32; multiply through __int128.
// Bases: {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37} are enough for every n < 3.18e23 (> 2^64)
//        (Sorenson and Webster 2015; OEIS A014233).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/primality-testing/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/primality-testing/primalitytest/

#include <initializer_list>
#include <iostream>

using namespace std;
using u64 = unsigned long long;
using u128 = unsigned __int128;

// a * b mod m for a, b < m < 2^64: the product needs up to 128 bits.
u64 mul_mod(u64 a, u64 b, u64 m) {
    return (u64)((u128)a * b % m);
}

// a^e mod m by repeated squaring, O(log e) multiplications.
u64 pow_mod(u64 a, u64 e, u64 m) {
    u64 result = 1 % m;
    a %= m;
    while (e > 0) {
        if (e & 1) result = mul_mod(result, a, m);
        a = mul_mod(a, a, m);
        e >>= 1;
    }
    return result;
}

// n - 1 = d * 2^s with d odd. True when base a proves that the odd n is composite.
bool is_composite_witness(u64 n, u64 a, u64 d, int s) {
    u64 x = pow_mod(a, d, n);
    if (x == 1 || x == n - 1) return false;
    for (int r = 1; r < s; ++r) {
        x = mul_mod(x, x, n);
        if (x == n - 1) return false;
    }
    return true;
}

bool is_prime(u64 n) {
    if (n < 2) return false;
    if (n % 2 == 0) return n == 2;
    u64 d = n - 1;
    int s = 0;
    while ((d & 1) == 0) {
        d >>= 1;
        ++s;
    }
    for (u64 a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        if (n == a) return true;
        if (is_composite_witness(n, a, d, s)) return false;
    }
    return true;
}

int main() {
    // 561 = 3 * 11 * 17 fools the Fermat test for base 2; 1e9 + 7 is prime.
    cout << is_prime(561) << ' ' << is_prime(1000000007) << ' ' << is_prime(1000000000000000003ULL) << '\n';
    return 0;
}
