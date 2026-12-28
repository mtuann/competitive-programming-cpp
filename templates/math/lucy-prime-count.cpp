// Template: Lucy_Hedgehog prime counting: pi(v) for every v in Q_n = { floor(n / i) } at once
// Signal: "count the primes up to n" (or a sum over primes) with n up to about 1e11-1e12, where a sieve to n
//         is too big; also phase one of the Min_25 sieve.
// Assumes: 1 <= n <= 1e12 (1e14 also runs: 940 MB); values indexed by the value itself (pi(v) = number of primes <= v).
//          vals holds Q_n in DESCENDING order (vals[0] = n, last = 1); idx(v) maps v in Q_n to its position:
//          v <= sq uses small_id[v], v > sq uses large_id[n / v]. Counts are exact (long long).
// Exposes: struct PrimeCount (PrimeCount(n), pi(v) for v in Q_n, vals, g), isqrt_ll(n), count_primes(n).
// Complexity: O(n^(3/4) / log n) time, O(sqrt(n)) memory (about 2 sqrt(n) values; 29 MB peak measured at n = 1e11).
//             Measured 0.06 s for n = 1e11 (Apple M4, clang -O2).
// Main trap: g(p - 1) is the count of primes below p (subtract it, or composites with a smaller prime
//            factor are removed twice); updating v in increasing order (g(v / p) must still be the old
//            value); std::sqrt without a correction; a v that is not in Q_n.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/min25-du-jiao/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/countingprimes/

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
    cout << count_primes(100) << '\n';            // 25
    PrimeCount pc(30);
    for (long long v : pc.vals) cout << v << ':' << pc.pi(v) << ' ';  // 30:10 15:6 10:4 7:4 6:3 5:3 4:2 3:2 2:1 1:0
    cout << '\n';
    return 0;
}
