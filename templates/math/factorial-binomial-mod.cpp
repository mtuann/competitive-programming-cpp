// Template: factorial and inverse-factorial tables modulo a prime
// Signal: many C(n, k) (choose positions, stars and bars) or n! / (n - k)! modulo a prime after one precompute.
// Assumes: mod is prime; the tables are indexed by the value itself, fact[0..max_n]; every query has
//          n <= max_n < mod (n >= mod makes fact[n] = 0: use Lucas). binom / perm return 0 outside 0 <= k <= n.
// Exposes: Comb(max_n, mod) with binom(n, k) = C(n, k) and perm(n, k) = n! / (n - k)!.
// Complexity: build O(max_n + log mod) time and 2 * 8 * (max_n + 1) bytes; each query O(1).
// Main trap: a table too small for the largest n actually queried (stars and bars needs m + n - 1),
//            or max_n >= mod.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/counting-basics/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/counting-basics/distributingapples/

#include <iostream>
#include <vector>

using namespace std;

long long mod_pow(long long a, long long e, long long mod) {
    long long result = 1 % mod;
    a %= mod;
    while (e > 0) {
        if (e & 1LL) result = result * a % mod;
        a = a * a % mod;
        e >>= 1LL;
    }
    return result;
}

struct Comb {
    int max_n;
    long long mod;
    vector<long long> fact, inv_fact;

    Comb(int max_n, long long mod) : max_n(max_n), mod(mod), fact(max_n + 1), inv_fact(max_n + 1) {
        fact[0] = 1;
        for (int i = 1; i <= max_n; ++i) fact[i] = fact[i - 1] * i % mod;
        inv_fact[max_n] = mod_pow(fact[max_n], mod - 2, mod);   // Fermat: one inverse
        for (int i = max_n; i > 0; --i) inv_fact[i - 1] = inv_fact[i] * i % mod;
    }

    long long binom(int n, int k) const {
        if (n < 0 || n > max_n || k < 0 || k > n) return 0;
        return fact[n] * inv_fact[k] % mod * inv_fact[n - k] % mod;
    }

    long long perm(int n, int k) const {
        if (n < 0 || n > max_n || k < 0 || k > n) return 0;
        return fact[n] * inv_fact[n - k] % mod;
    }
};

int main() {
    const long long MOD = 1000000007LL;
    Comb comb(5, MOD);
    cout << comb.binom(5, 2) << ' ' << comb.perm(5, 2) << '\n';   // 10 20
    return 0;
}
