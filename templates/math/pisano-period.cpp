// Template: Pisano period pi(m) of the Fibonacci numbers modulo m, and F(n) mod m for a huge n
// Signal: "F(n) mod m" where n is far beyond 1e18 (a decimal string, a^b, F(F(n))), or "after how many
//         steps does the Fibonacci sequence modulo m repeat".
// Assumes: 1 <= m <= 1e12 for pisano(m) (trial division to sqrt(m) and sqrt(2 (p + 1))); m < 2^62 for the
//          other functions. F(0) = 0, F(1) = 1. pi(m) is the least k > 0 with F(k) = 0 and F(k + 1) = 1 (mod m);
//          pi(1) = 1. Decimal strings have no sign and no leading '+'.
// Exposes: fib_pair(n, m) -> (F(n), F(n + 1)) mod m (n as unsigned __int128); pisano_brute(m); pisano(m);
//          mod_decimal(s, m); fib_mod_decimal(s, m).
// Complexity: fib_pair O(log n); pisano_brute O(pi(m)) <= O(6m); pisano O(sqrt m + d(N) log N log p) per prime
//             p of m, N = p - 1 or 2 (p + 1); mod_decimal O(|s|).
// Main trap: the formula pi(p^k) = p^(k-1) pi(p) is proved only when pi(p^2) != pi(p) (no such "Wall-Sun-Sun"
//            prime exists below 2^64, so it is safe for every m here); pi(m) of a composite m is the lcm over
//            prime powers, not the product; the brute force must stop at the pair (0, 1), not at the value 0.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/linear-recurrence/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/linear-recurrence/colossalfibonaccinumbers/

#include <iostream>
#include <numeric>
#include <string>
#include <utility>
#include <vector>

using namespace std;

using u64 = unsigned long long;
using u128 = unsigned __int128;

// Fast doubling: F(2k) = F(k) (2F(k + 1) - F(k)), F(2k + 1) = F(k)^2 + F(k + 1)^2.
pair<u64, u64> fib_pair(u128 n, u64 m) {
    if (n == 0) return {0, 1 % m};
    auto [a, b] = fib_pair(n / 2, m);                     // a = F(k), b = F(k + 1), k = n / 2
    u64 c = (u64)((u128)a * ((2 * (u128)b + m - a) % m) % m);  // F(2k)
    u64 d = (u64)(((u128)a * a + (u128)b * b) % m);      // F(2k + 1)
    if (n % 2 == 0) return {c, d};
    return {d, (c + d) % m};
}

// Walk the pairs (F(i), F(i + 1)) mod m until (0, 1) comes back. At most 6m steps.
u64 pisano_brute(u64 m) {
    if (m == 1) return 1;
    u64 a = 0, b = 1, k = 0;
    do {
        u64 c = (a + b) % m;
        a = b, b = c, ++k;
    } while (!(a == 0 && b == 1));
    return k;
}

vector<pair<u64, int>> factorize(u64 x) {
    vector<pair<u64, int>> f;
    for (u64 q = 2; q * q <= x; ++q)
        if (x % q == 0) {
            int e = 0;
            while (x % q == 0) x /= q, ++e;
            f.push_back({q, e});
        }
    if (x > 1) f.push_back({x, 1});
    return f;
}

// pi(p) for a prime p: the least divisor d of N with F(d) = 0, F(d + 1) = 1 (mod p), where
// N = p - 1 if p = +-1 (mod 10) and N = 2 (p + 1) if p = +-3 (mod 10); pi(2) = 3, pi(5) = 20.
u64 pisano_prime(u64 p) {
    if (p == 2) return 3;
    if (p == 5) return 20;
    u64 N = (p % 10 == 1 || p % 10 == 9) ? p - 1 : 2 * (p + 1);
    for (auto [q, e] : factorize(N))
        for (int i = 0; i < e; ++i) {
            if (fib_pair(N / q, p) != make_pair(0ULL, 1ULL)) break;
            N /= q;                                       // still a period: remove one factor q
        }
    return N;
}

// pi(m) = lcm over p^k || m of p^(k - 1) pi(p).
u64 pisano(u64 m) {
    u64 res = 1;
    for (auto [p, k] : factorize(m)) {
        u64 t = pisano_prime(p);
        for (int i = 1; i < k; ++i) t *= p;
        res = res / gcd(res, t) * t;
    }
    return res;
}

// n mod m for n given as a decimal string (Horner's rule).
u64 mod_decimal(const string& s, u64 m) {
    u64 r = 0;
    for (char ch : s) r = (u64)(((u128)r * 10 + (u64)(ch - '0')) % m);
    return r;
}

// F(n) mod m for a decimal string n: reduce n modulo the period first.
u64 fib_mod_decimal(const string& s, u64 m) {
    return fib_pair(mod_decimal(s, pisano(m)), m).first;
}

int main() {
    for (u64 m = 1; m <= 12; ++m) cout << pisano(m) << ' ';  // 1 3 8 6 20 24 16 12 24 60 10 24
    cout << '\n';
    cout << pisano(1000) << '\n';                             // 1500
    cout << fib_mod_decimal("123456789012345678901234567890", 1000000007) << '\n';  // 244030532
    return 0;
}
