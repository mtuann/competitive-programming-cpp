// Problem: Counting Primes
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/counting_primes
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/countingprimes/
// Approach: Lucy_Hedgehog's prime counting on Q_n (templates/math/lucy-prime-count.cpp); O(n^(3/4) / log n).

#include <cmath>
#include <iostream>
#include <vector>

using namespace std;

long long isqrt_ll(long long n) {
    long long r = (long long)sqrtl((long double)n);
    while (r * r > n) --r;
    while ((r + 1) * (r + 1) <= n) ++r;
    return r;
}

struct PrimeCount {
    long long n, sq;
    vector<long long> vals;     // Q_n, descending
    vector<long long> g;        // g[i] = pi(vals[i]) after the sieve
    vector<int> small_id, large_id;

    int idx(long long v) const { return v <= sq ? small_id[v] : large_id[n / v]; }

    explicit PrimeCount(long long n) : n(n), sq(isqrt_ll(n)), small_id(sq + 2), large_id(sq + 2) {
        for (long long l = 1; l <= n; l = n / (n / l) + 1) {
            long long v = n / l;
            if (v <= sq) small_id[v] = (int)vals.size();
            else large_id[n / v] = (int)vals.size();
            vals.push_back(v);
            g.push_back(v - 1);  // g_0(v): the integers 2..v ("all of them might be prime")
        }
        // Round p: remove the numbers whose smallest prime factor is p. Only v >= p * p change.
        for (long long p = 2; p <= sq; ++p) {
            if (g[idx(p)] == g[idx(p - 1)]) continue;  // p is not prime
            long long below = g[idx(p - 1)];            // primes smaller than p
            long long p2 = p * p;
            for (size_t i = 0; i < vals.size() && vals[i] >= p2; ++i)
                g[i] -= g[idx(vals[i] / p)] - below;
        }
    }

    long long pi(long long v) const { return g[idx(v)]; }
};

long long count_primes(long long n) { return n < 2 ? 0 : PrimeCount(n).pi(n); }

int main() {
    long long n;
    if (!(cin >> n)) return 0;
    cout << count_primes(n) << '\n';
    return 0;
}
