// Template: integer k-th root floor(a^(1/k)) for 64-bit a, exact (a floating guess, then integer correction)
// Signal: "is n a perfect square / cube / power?", "how many perfect powers are <= n", floor(sqrt(n)) for n near 10^18,
//         loop bounds like "for p while p * p <= n" computed once.
// Assumes: 0 <= a < 2^64 (unsigned), 1 <= k <= 64; no arrays or ranges.
// Exposes: pow_leq(r, k, a) = [r^k <= a] without overflow, kth_root(a, k), isqrt(a), is_perfect_power(a, k).
// Complexity: O(k) per correction step and O(1) correction steps in practice (the guess is within a few units);
//             O(1) memory.
// Main trap: trusting (long long)sqrt(n) or pow(n, 1.0 / k): a double has 53 bits (long double is not wider on every
//            platform), so near 10^18 the guess can be off by one, and r * r or r^k overflows while you check it.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/number-theory-basics/

#include <cmath>
#include <iostream>

using namespace std;
using u64 = unsigned long long;

// r^k <= a, computed with an early exit so that no product overflows.
bool pow_leq(u64 r, int k, u64 a) {
    u64 p = 1;
    for (int i = 0; i < k; ++i) {
        if (r != 0 && p > a / r) return false;   // p * r would exceed a
        p *= r;
    }
    return p <= a;
}

// floor(a^(1/k)).
u64 kth_root(u64 a, int k) {
    if (k == 1 || a <= 1) return a;
    u64 r = (u64)powl((long double)a, 1.0L / k);   // a guess; may be off by a few units either way
    while (r > 0 && !pow_leq(r, k, a)) --r;        // too big: step down
    while (pow_leq(r + 1, k, a)) ++r;              // too small: step up
    return r;
}

u64 isqrt(u64 a) { return kth_root(a, 2); }

bool is_perfect_power(u64 a, int k) {               // a = r^k for some integer r
    u64 r = kth_root(a, k), p = 1;
    for (int i = 0; i < k; ++i) p *= r;              // r^k <= a: no overflow
    return p == a;
}

int main() {
    cout << kth_root(216, 3) << ' ' << kth_root(215, 3) << ' ' << isqrt(999999999999999999ULL) << ' '
         << kth_root(18446744073709551615ULL, 64) << '\n';   // 6 5 999999999 1
    return 0;
}
