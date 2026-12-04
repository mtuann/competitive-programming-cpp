// Template: tetration a^^b mod m (a power tower a^(a^(...^a)) of height b) by the generalized Euler theorem
// Signal: "a^a^...^a (b times) modulo m", "a^(b^c) mod m with a, m not coprime", exponent towers of any height.
// Assumes: 0 <= a, b <= 10^9, 1 <= m <= 10^9; 0^0 = 1, a^^0 = 1, a^^1 = a; no arrays or ranges.
// Exposes: phi(m) by trial division, tower_sat(a, b) = min(a^^b, SAT), tetration_mod(a, b, m).
// Complexity: O(sqrt m) per level of the chain m -> phi(m) -> ... -> 1, which has O(log m) levels; O(log m) recursion depth.
// Main trap: reducing an exponent k to k mod phi(m) when gcd(a, m) > 1 (wrong); use k mod phi(m) + phi(m),
//            and only when k >= phi(m) (small exponents are kept exact: tower_sat decides which case holds).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/modular-arithmetic/

#include <iostream>

using namespace std;
using u64 = unsigned long long;

const u64 SAT = 1ULL << 62;   // every value >= SAT counts as "huge"

// Euler's totient by trial division, O(sqrt m).
u64 phi(u64 m) {
    u64 result = m;
    for (u64 p = 2; p * p <= m; ++p) {
        if (m % p) continue;
        while (m % p == 0) m /= p;
        result -= result / p;
    }
    if (m > 1) result -= result / m;
    return result;
}

// min(a^e, SAT) for a >= 2; at most 62 multiplications before it saturates.
u64 pow_sat(u64 a, u64 e) {
    u64 r = 1;
    while (e-- > 0) {
        if (r > SAT / a) return SAT;
        r *= a;
    }
    return r;
}

// min(a^^b, SAT) for a >= 1: the tower is exact while it is small, SAT once it is huge.
u64 tower_sat(u64 a, u64 b) {
    if (a == 1) return 1;
    u64 t = 1;
    for (u64 i = 0; i < b && t < SAT; ++i) t = pow_sat(a, t);
    return t;
}

u64 pow_mod(u64 a, u64 e, u64 m) {   // m <= 10^9: products fit in 64 bits
    u64 r = 1 % m;
    a %= m;
    while (e > 0) {
        if (e & 1) r = r * a % m;
        a = a * a % m;
        e >>= 1;
    }
    return r;
}

// a^^b mod m for a >= 2, b >= 1.
u64 tower_mod(u64 a, u64 b, u64 m) {
    if (m == 1) return 0;
    if (b == 1) return a % m;
    u64 k = tower_sat(a, b - 1);          // the true exponent, or SAT if it is huge
    u64 ph = phi(m);
    u64 e = k < ph ? k : tower_mod(a, b - 1, ph) + ph;   // generalized Euler: valid once k >= phi(m)
    return pow_mod(a, e, m);
}

u64 tetration_mod(u64 a, u64 b, u64 m) {
    if (b == 0) return 1 % m;             // empty tower
    if (a == 0) return (b % 2 == 0 ? 1 : 0) % m;   // 0^^1 = 0, 0^^2 = 0^0 = 1, 0^^3 = 0^1 = 0, ...
    if (a == 1) return 1 % m;
    return tower_mod(a, b, m);
}

int main() {
    cout << tetration_mod(2, 3, 1000) << ' ' << tetration_mod(3, 3, 5) << ' ' << tetration_mod(2, 4, 100000) << '\n';   // 16 2 65536
    return 0;
}
