// Problem: Binomial Coefficient
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/binomial_coefficient
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lucas-theorem/binomialcoefficient/
// Limits: T <= 2 * 10^5 cases, one modulus 1 <= m <= 10^6 for all of them, 0 <= k <= n <= 10^18. TL 10 s.
// Idea: split m into prime powers p^e; modulo p^e write n! = p^v(n) f(n) with f(n) computed digit by digit
//       in base p from a table of size p^e (the generalization of Lucas), then join the residues by CRT.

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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    long long m;
    cin >> t >> m;
    BinomialModAny comb(m);
    while (t--) {
        long long n, k;
        cin >> n >> k;
        cout << comb.binom(n, k) << '\n';
    }
    return 0;
}
