// Template: C(n, k) mod any m (prime powers + CRT, often called "exLucas")
// Signal: C(n, k) mod m for a composite m (e.g. 10^6, 142857, 2^20) with n, k up to 10^18.
// Assumes: 1 <= m <= about 10^7 (one table of size p^e per prime power p^e of m); 0 <= n, k < 2^63;
//          k > n or k < 0 gives 0. Every product fits in long long because m <= 10^7 < 3 * 10^9.
// Exposes: BinomPrimePower(p, e) with binom(n, k) mod p^e, and BinomialModAny(m) with binom(n, k) mod m.
// Idea: n! = p^v(n) * f(n) with p not dividing f(n); f(n) = P(q)^(n / q) * P(n mod q) * f(n / p) (mod q),
//       where q = p^e and P(x) = product of the i <= x with p not dividing i. Then
//       C(n, k) = p^(v(n) - v(k) - v(n - k)) * f(n) / (f(k) f(n - k)) mod q, and CRT joins the prime powers.
// Complexity: build O(m) time and memory in total, query O(sum over p^e of log_p(n) * log n).
// Main trap: dividing by f(k) with Fermat (q is not prime: use the extended Euclidean inverse), and
//            dropping the factor P(q)^(n / q) (it is -1 mod q for odd p, not 1). The exponent of p in
//            C(n, k) is the number of carries of k + (n - k) in base p (Kummer), at most log_p n.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/lucas-theorem/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lucas-theorem/binomialcoefficient/

#include <iostream>
#include <vector>

using namespace std;

long long inverse_mod(long long a, long long m) {  // gcd(a, m) = 1 assumed
    long long g = m, x = 0, x1 = 1, r = a % m;
    while (r != 0) {
        long long t = g / r;
        g -= t * r, swap(g, r);
        x -= t * x1, swap(x, x1);
    }
    return ((x % m) + m) % m;
}

long long pow_mod(long long a, long long e, long long m) {
    long long r = 1 % m;
    for (a %= m; e > 0; e >>= 1, a = a * a % m)
        if (e & 1) r = r * a % m;
    return r;
}

struct BinomPrimePower {
    long long p, e, q;
    vector<long long> prod;  // prod[x] = product of 1 <= i <= x with p not dividing i, mod q

    BinomPrimePower(long long p_, long long e_) : p(p_), e(e_), q(1) {
        for (int i = 0; i < e; ++i) q *= p;
        prod.assign(q + 1, 1);
        for (long long i = 1; i <= q; ++i) prod[i] = (i % p == 0) ? prod[i - 1] : prod[i - 1] * i % q;
    }
    long long f(long long n) const {  // n! with every factor p removed, mod q
        long long r = 1;
        for (; n > 0; n /= p) r = r * pow_mod(prod[q], n / q, q) % q * prod[n % q] % q;
        return r;
    }
    static long long v(long long n, long long p) {  // exponent of p in n! (Legendre)
        long long c = 0;
        for (; n > 0; n /= p) c += n / p;
        return c;
    }
    long long binom(long long n, long long k) const {
        if (k < 0 || k > n) return 0;
        long long t = v(n, p) - v(k, p) - v(n - k, p);
        if (t >= e) return 0;
        long long r = f(n) * inverse_mod(f(k), q) % q * inverse_mod(f(n - k), q) % q;
        for (int i = 0; i < t; ++i) r = r * p % q;
        return r;
    }
};

struct BinomialModAny {
    long long m;
    vector<BinomPrimePower> parts;

    explicit BinomialModAny(long long m_) : m(m_) {
        long long x = m;
        for (long long p = 2; p * p <= x; ++p)
            if (x % p == 0) {
                int e = 0;
                while (x % p == 0) x /= p, ++e;
                parts.emplace_back(p, e);
            }
        if (x > 1) parts.emplace_back(x, 1);
    }
    long long binom(long long n, long long k) const {  // CRT over the prime powers
        if (m == 1 || k < 0 || k > n) return 0;
        long long r = 0, mod = 1;
        for (const auto& b : parts) {  // keep r mod `mod`; add the residue mod b.q
            long long a = b.binom(n, k);
            long long t = (a - r % b.q + b.q) % b.q * inverse_mod(mod % b.q, b.q) % b.q;
            r += mod * t;
            mod *= b.q;
        }
        return r % m;
    }
};

int main() {
    BinomialModAny comb(60);
    cout << comb.binom(20, 10) << '\n';  // C(20, 10) = 184756 = 3079 * 60 + 16
    BinomPrimePower two(2, 3);
    cout << two.binom(10, 4) << '\n';  // C(10, 4) = 210 = 26 * 8 + 2
    return 0;
}
