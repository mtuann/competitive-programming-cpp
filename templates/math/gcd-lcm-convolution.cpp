// Template: GCD and LCM convolution by divisor / multiple zeta and Mobius transforms
// Signal: c[k] = sum over pairs with gcd(i, j) = k (or lcm(i, j) = k) of a[i] * b[j], for all k <= n.
// Assumes: arrays are indexed by the value itself, size n + 1, entries 1..n in use and entry 0 ignored
//          (it is kept untouched); values are already reduced modulo mod; 1 <= mod < 2^31; n <= 10^6.
// Exposes: divisor_zeta / divisor_mobius (over divisors), multiple_zeta / multiple_mobius (over multiples),
//          gcd_convolution(a, b, mod), lcm_convolution(a, b, mod).
// Complexity: O(n log log n) additions per transform (one pass per prime p over the multiples of p).
// Main trap: running a transform in the wrong direction, or indexing from 0 (there is no "value 0").
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/dirichlet-prefix-sums/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/dirichlet-prefix-sums/gcdconvolution/

#include <iostream>
#include <vector>

using namespace std;

// The primes up to n (simple sieve of Eratosthenes).
vector<int> primes_up_to(int n) {
    vector<char> composite(n + 1, 0);
    vector<int> primes;
    for (int i = 2; i <= n; ++i) {
        if (!composite[i]) {
            primes.push_back(i);
            for (long long j = (long long)i * i; j <= n; j += i) {
                composite[j] = 1;
            }
        }
    }
    return primes;
}

// f[m] <- sum_{d | m} f[d]   (zeta transform over the divisor order).
void divisor_zeta(vector<long long>& f, long long mod) {
    int n = (int)f.size() - 1;
    for (int p : primes_up_to(n)) {
        for (int i = 1; (long long)i * p <= n; ++i) {
            f[i * p] = (f[i * p] + f[i]) % mod;
        }
    }
}

// Inverse of divisor_zeta: f[m] <- sum_{d | m} mu(m / d) f[d].
void divisor_mobius(vector<long long>& f, long long mod) {
    int n = (int)f.size() - 1;
    for (int p : primes_up_to(n)) {
        for (int i = n / p; i >= 1; --i) {
            f[i * p] = (f[i * p] - f[i] + mod) % mod;
        }
    }
}

// f[d] <- sum_{d | m} f[m]   (zeta transform over the multiple order).
void multiple_zeta(vector<long long>& f, long long mod) {
    int n = (int)f.size() - 1;
    for (int p : primes_up_to(n)) {
        for (int i = n / p; i >= 1; --i) {
            f[i] = (f[i] + f[i * p]) % mod;
        }
    }
}

// Inverse of multiple_zeta: f[d] <- sum_{d | m} mu(m / d) f[m].
void multiple_mobius(vector<long long>& f, long long mod) {
    int n = (int)f.size() - 1;
    for (int p : primes_up_to(n)) {
        for (int i = 1; (long long)i * p <= n; ++i) {
            f[i] = (f[i] - f[i * p] + mod) % mod;
        }
    }
}

// c[k] = sum_{gcd(i, j) = k} a[i] * b[j] mod mod, for 1 <= k <= n.
vector<long long> gcd_convolution(vector<long long> a, vector<long long> b, long long mod) {
    multiple_zeta(a, mod);
    multiple_zeta(b, mod);
    for (size_t i = 1; i < a.size(); ++i) {
        a[i] = a[i] * b[i] % mod;
    }
    multiple_mobius(a, mod);
    return a;
}

// c[k] = sum_{lcm(i, j) = k} a[i] * b[j] mod mod, for 1 <= k <= n (pairs with lcm > n are dropped).
vector<long long> lcm_convolution(vector<long long> a, vector<long long> b, long long mod) {
    divisor_zeta(a, mod);
    divisor_zeta(b, mod);
    for (size_t i = 1; i < a.size(); ++i) {
        a[i] = a[i] * b[i] % mod;
    }
    divisor_mobius(a, mod);
    return a;
}

int main() {
    const long long MOD = 998244353LL;
    vector<long long> a = {0, 1, 2, 3, 4, 5, 6};
    vector<long long> b = {0, 6, 5, 4, 3, 2, 1};
    vector<long long> g = gcd_convolution(a, b, MOD);
    vector<long long> l = lcm_convolution(a, b, MOD);
    for (size_t k = 1; k < g.size(); ++k) {
        cout << g[k] << " \n"[k + 1 == g.size()];
    }
    for (size_t k = 1; k < l.size(); ++k) {
        cout << l[k] << " \n"[k + 1 == l.size()];
    }
    return 0;
}
