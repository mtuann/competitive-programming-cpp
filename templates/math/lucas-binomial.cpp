// Template: Lucas theorem binomial (prime modulus, n and k far larger than p)
// Signal: C(n, k) mod p for a small prime p while n, k can reach 10^18, so n! is divisible by p.
// Assumes: p prime with p <= about 10^7 (two tables of p numbers); 0 <= n, k < 2^63; k > n or k < 0 gives 0.
//          Digits are taken base p from the lowest: n = sum n_i p^i, k = sum k_i p^i.
// Exposes: LucasCombPrime(p) with small_binom(n, k) for 0 <= n, k < p and binom(n, k).
// Complexity: build O(p) time and memory, query O(log_p n).
// Main trap: n!/(k!(n-k)!) with factorial tables when n >= p (the factorials are 0 mod p), and using
//            Lucas for a composite modulus (it needs a prime; prime powers need Granville / exLucas).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/lucas-theorem/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lucas-theorem/tricolorpyramid/

#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

long long mod_pow(long long a, long long e, long long mod) {
    long long result = 1 % mod;
    a %= mod;
    while (e > 0) {
        if (e & 1LL) {
            result = static_cast<long long>((static_cast<__int128>(result) * a) % mod);
        }
        a = static_cast<long long>((static_cast<__int128>(a) * a) % mod);
        e >>= 1LL;
    }
    return result;
}

struct LucasCombPrime {
    int p;
    vector<long long> fact;
    vector<long long> inv_fact;

    explicit LucasCombPrime(int prime) : p(prime), fact(prime), inv_fact(prime) {
        fact[0] = 1;
        for (int i = 1; i < p; ++i) {
            fact[i] = fact[i - 1] * i % p;
        }
        inv_fact[p - 1] = mod_pow(fact[p - 1], p - 2, p);
        for (int i = p - 1; i > 0; --i) {
            inv_fact[i - 1] = inv_fact[i] * i % p;
        }
    }

    long long small_binom(int n, int k) const {
        if (k < 0 || k > n) {
            return 0;
        }
        return fact[n] * inv_fact[k] % p * inv_fact[n - k] % p;
    }

    long long binom(long long n, long long k) const {
        if (k < 0 || k > n) {
            return 0;
        }
        long long result = 1;
        while (n > 0 || k > 0) {
            int ni = static_cast<int>(n % p);
            int ki = static_cast<int>(k % p);
            if (ki > ni) {
                return 0;
            }
            result = result * small_binom(ni, ki) % p;
            n /= p;
            k /= p;
        }
        return result;
    }
};

int main() {
    LucasCombPrime comb(7);
    cout << comb.binom(1000, 456) << '\n';  // digits 2626 and 1221 in base 7: 2 * 1 * 1 * 6 = 12 = 5 (mod 7)
    return 0;
}
