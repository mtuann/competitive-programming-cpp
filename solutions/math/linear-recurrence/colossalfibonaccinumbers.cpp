// Problem: 11582 - Colossal Fibonacci Numbers!
// Judge: UVa
// Source URL: https://onlinejudge.org/external/115/11582.pdf
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/linear-recurrence/colossalfibonaccinumbers/
// Limits: t <= 10000 cases; 0 <= a, b < 2^64 (not both 0); 1 <= n <= 1000. Print F(a^b) mod n, F(0) = 0, F(1) = 1.
// F mod n repeats with period P = pi(n) <= 6n, so F(a^b) = F(a^b mod P) (mod n); a^b mod P by binary
// exponentiation (b = 0 gives a^0 = 1). fib_pair and pisano are the ones from templates/math/pisano-period.cpp.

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

u64 pow_mod(u64 a, u64 b, u64 m) {
    u64 r = 1 % m;
    a %= m;
    for (; b > 0; b >>= 1, a = (u64)((u128)a * a % m))
        if (b & 1) r = (u64)((u128)r * a % m);
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    vector<u64> period(1001, 0);
    for (u64 n = 1; n <= 1000; ++n) period[n] = pisano(n);
    int t;
    if (!(cin >> t)) return 0;
    while (t--) {
        u64 a, b, n;
        cin >> a >> b >> n;
        u64 e = pow_mod(a, b, period[n]);          // a^b mod pi(n)
        cout << fib_pair(e, n).first << '\n';
    }
    return 0;
}
