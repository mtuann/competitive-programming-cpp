// Problem: Counting Necklaces
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2209
// Topic: Burnside's lemma over the rotation group C_n, divisor form
// Idea: the rotations r with gcd(n, r) = d are exactly phi(n / d) of them, so
//       sum over r of m^gcd(n, r) = sum over d | n of phi(n / d) * m^d; divide by n with a modular inverse.
// Complexity: O(sqrt(n)) to list the divisors and primes, then O(d(n) * (log n + number of primes)).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/burnside-polya/countingnecklaces/

#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

long long mod_pow(long long base, long long exp) {
    base %= MOD;
    long long result = 1;
    while (exp > 0) {
        if (exp & 1) result = result * base % MOD;
        base = base * base % MOD;
        exp >>= 1;
    }
    return result;
}

int main() {
    long long n, m;
    cin >> n >> m;
    vector<long long> primes;                       // distinct primes of n: phi of any divisor uses only these
    long long rest = n;
    for (long long p = 2; p * p <= rest; ++p)
        if (rest % p == 0) {
            primes.push_back(p);
            while (rest % p == 0) rest /= p;
        }
    if (rest > 1) primes.push_back(rest);
    auto phi = [&](long long x) {
        long long res = x;
        for (long long p : primes)
            if (x % p == 0) res = res / p * (p - 1);
        return res;
    };
    long long sum = 0;
    for (long long d = 1; d * d <= n; ++d) {
        if (n % d) continue;
        sum = (sum + phi(n / d) % MOD * mod_pow(m, d)) % MOD;          // phi(n / d) rotations have gcd d
        long long e = n / d;
        if (e != d) sum = (sum + phi(n / e) % MOD * mod_pow(m, e)) % MOD;
    }
    cout << sum * mod_pow(n, MOD - 2) % MOD << '\n';
    return 0;
}
