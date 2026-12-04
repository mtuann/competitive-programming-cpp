// Template: sums of two squares: which n are a^2 + b^2, how many ways, and every pair (a, b)
// Signal: "write n as a sum of two squares", "lattice points on the circle x^2 + y^2 = n", "count integer points
//         at distance sqrt(n) from the origin", Gaussian integers.
// Assumes: 0 <= n <= 10^18; the factorization of n is given as (prime, exponent) pairs in any order (trial division
//          here; use pollard-rho-factorize.cpp beyond about 10^12); GCC/Clang __int128; no arrays or ranges.
// Exposes: is_sum_of_two_squares(fac), count_representations(fac) = r2(n), the number of integer pairs (a, b) with
//          signs and order; prime_two_squares(p) = (a, b) with a^2 + b^2 = p for p = 2 or p = 1 mod 4;
//          all_two_squares(n, fac) = every pair (a, b) with a, b >= 0 and a^2 + b^2 = n, sorted.
// Complexity: prime_two_squares: O(log p) multiplications per non-residue tried (expected 2 tries) plus a Euclid
//             run; all_two_squares: O(d) Gaussian products for d = prod over p = 1 mod 4 of (e_p + 1). O(d) memory.
// Main trap: forgetting that a prime q = 3 mod 4 must appear to an even power (then it splits off as q^(e/2) in
//            both a and b); and overflow: a, b <= 10^9 but a^2 + b^2 needs 64 bits, intermediate products __int128.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/number-theory-basics/

#include <algorithm>
#include <cmath>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;
using u64 = unsigned long long;
using i128 = __int128;
using Fac = vector<pair<u64, int>>;   // (prime, exponent)

u64 mul_mod(u64 a, u64 b, u64 m) { return (u64)((unsigned __int128)a * b % m); }
u64 pow_mod(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    a %= m;
    for (; e > 0; e >>= 1, a = mul_mod(a, a, m))
        if (e & 1) r = mul_mod(r, a, m);
    return r;
}

Fac factorize_trial(u64 n) {          // O(sqrt n); fine up to about 10^12
    Fac f;
    for (u64 p = 2; p * p <= n; ++p)
        if (n % p == 0) {
            int e = 0;
            while (n % p == 0) n /= p, ++e;
            f.push_back({p, e});
        }
    if (n > 1) f.push_back({n, 1});
    return f;
}

// n > 0 is a sum of two squares iff every prime q = 3 mod 4 has an even exponent (Fermat-Euler).
bool is_sum_of_two_squares(const Fac& fac) {
    for (auto [p, e] : fac)
        if (p % 4 == 3 && e % 2 == 1) return false;
    return true;
}

// r2(n) = 4 * prod over p = 1 mod 4 of (e + 1), or 0; signs and order count (r2(5) = 8). For n >= 1.
u64 count_representations(const Fac& fac) {
    if (!is_sum_of_two_squares(fac)) return 0;
    u64 r = 4;
    for (auto [p, e] : fac)
        if (p % 4 == 1) r *= (u64)(e + 1);
    return r;
}

// (a, b) with a^2 + b^2 = p, a >= b >= 0, for p = 2 or a prime p = 1 mod 4 (Hermite-Serret / Cornacchia).
pair<u64, u64> prime_two_squares(u64 p) {
    if (p == 2) return {1, 1};
    u64 x = 0;
    for (u64 c = 2;; ++c)                                  // a quadratic non-residue c: c^((p-1)/2) = -1
        if (pow_mod(c, (p - 1) / 2, p) == p - 1) { x = pow_mod(c, (p - 1) / 4, p); break; }
    u64 a = p, b = x;                                      // x^2 = -1 mod p
    while ((i128)b * b > (i128)p) { u64 r = a % b; a = b; b = r; }   // Euclid until b < sqrt(p)
    u64 c = 0;
    { u64 rest = p - b * b; c = (u64)sqrtl((long double)rest); while (c * c > rest) --c; while ((c + 1) * (c + 1) <= rest) ++c; }
    return {max(b, c), min(b, c)};
}

// Every (a, b), a, b >= 0, with a^2 + b^2 = n, sorted by a. Gaussian integers: n = N(z) with z = a + b i.
vector<pair<u64, u64>> all_two_squares(u64 n, const Fac& fac) {
    if (n == 0) return {{0, 0}};
    if (!is_sum_of_two_squares(fac)) return {};
    using G = pair<i128, i128>;                            // re + im * i
    auto mul = [](G x, G y) { return G{x.first * y.first - x.second * y.second, x.first * y.second + x.second * y.first}; };
    vector<G> zs = {{1, 0}};
    for (auto [p, e] : fac) {
        if (p == 2) {
            for (auto& z : zs) for (int i = 0; i < e; ++i) z = mul(z, G{1, 1});      // 2 = -i (1 + i)^2
        } else if (p % 4 == 3) {
            i128 q = 1;
            for (int i = 0; i < e / 2; ++i) q *= (i128)p;                          // q^(e/2) divides both a and b
            for (auto& z : zs) z = {z.first * q, z.second * q};
        } else {
            auto [s, t] = prime_two_squares(p);
            G pi{(i128)s, (i128)t}, pib{(i128)s, -(i128)t};                          // p = pi * conj(pi)
            vector<G> next;
            for (auto& z : zs)
                for (int k = 0; k <= e; ++k) {                                    // pi^k conj(pi)^(e-k)
                    G w = z;
                    for (int i = 0; i < k; ++i) w = mul(w, pi);
                    for (int i = k; i < e; ++i) w = mul(w, pib);
                    next.push_back(w);
                }
            zs.swap(next);
        }
    }
    vector<pair<u64, u64>> out;
    for (G z : zs)
        for (int u = 0; u < 4; ++u) {                                             // the four units 1, i, -1, -i
            if (z.first >= 0 && z.second >= 0) out.push_back({(u64)z.first, (u64)z.second});
            z = {-z.second, z.first};                                             // multiply by i
        }
    sort(out.begin(), out.end());
    out.erase(unique(out.begin(), out.end()), out.end());
    return out;
}

int main() {
    auto [a, b] = prime_two_squares(13);
    cout << a << ' ' << b << ' ' << count_representations(factorize_trial(25)) << '\n';   // 3 2 12
    for (auto [x, y] : all_two_squares(65, factorize_trial(65))) cout << x << ' ' << y << '\n';
    return 0;
}
