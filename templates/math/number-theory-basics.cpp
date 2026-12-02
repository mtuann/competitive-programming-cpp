// Template: number theory basics
// Signal: divisibility, primes, factorization or divisor counts on numbers up to a known bound.
// Assumes: values are non-negative; build_spf(n) needs n + 1 ints of memory (40 MB for n = 1e7); spf is indexed by the value x itself.
// Exposes: gcd_ll, lcm_ll, factorize_trial(n), build_spf(n), factorize_with_spf(x, spf), count_divisors(x, spf).
// Complexity: factorize_trial O(sqrt n); build_spf O(n log log n); factorize_with_spf O(log x).
// Main trap: forgetting the prime left over after trial division, and building spf one cell too short.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/number-theory-basics/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/number-theory-basics/countingdivisors/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

long long gcd_ll(long long a, long long b) {
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    return a < 0 ? -a : a;
}

long long lcm_ll(long long a, long long b) {
    if (a == 0 || b == 0) return 0;
    return a / gcd_ll(a, b) * b;
}

// Prime factorization of one number n >= 1 as (prime, exponent) pairs, primes increasing.
vector<pair<long long, int>> factorize_trial(long long n) {
    vector<pair<long long, int>> factors;
    for (long long d = 2; d * d <= n; ++d) {
        if (n % d != 0) continue;
        int cnt = 0;
        while (n % d == 0) {
            n /= d;
            ++cnt;
        }
        factors.push_back({d, cnt});
    }
    if (n > 1) factors.push_back({n, 1});
    return factors;
}

// spf[x] = smallest prime factor of x for 2 <= x <= n (spf[0] = spf[1] = 0).
vector<int> build_spf(int n) {
    vector<int> spf(n + 1, 0);
    for (int i = 2; i <= n; ++i) {
        if (spf[i] == 0) {
            spf[i] = i;
            if (1LL * i * i <= n) {
                for (int j = i * i; j <= n; j += i) {
                    if (spf[j] == 0) {
                        spf[j] = i;
                    }
                }
            }
        }
    }
    return spf;
}

vector<pair<int, int>> factorize_with_spf(int x, const vector<int> &spf) {
    vector<pair<int, int>> factors;
    while (x > 1) {
        int p = spf[x];
        int cnt = 0;
        while (x % p == 0) {
            x /= p;
            ++cnt;
        }
        factors.push_back({p, cnt});
    }
    return factors;
}

// tau(x) = (e1 + 1)(e2 + 1)...(ek + 1); tau(1) = 1.
long long count_divisors(int x, const vector<int> &spf) {
    long long result = 1;
    for (const auto &[p, e] : factorize_with_spf(x, spf)) {
        result *= e + 1;
    }
    return result;
}

int main() {
    cout << gcd_ll(84, 30) << ' ' << lcm_ll(21, 6) << '\n';
    for (const auto &[p, e] : factorize_trial(1000000007LL * 6)) cout << p << '^' << e << ' ';
    cout << '\n';

    vector<int> spf = build_spf(100);
    for (const auto &[p, e] : factorize_with_spf(84, spf)) cout << p << '^' << e << ' ';
    cout << '\n' << count_divisors(84, spf) << '\n';
    return 0;
}
