// Template: Mobius function, Euler phi and gcd counting by divisors (linear sieve + multiples loops)
// Signal: count pairs (or subsets) of an array by their gcd: "gcd = 1", "gcd exactly g", "coprime with x";
// values bounded by MAX (about 10^6 to 10^7), so arrays indexed by every d <= MAX fit.
// Assumes: values are positive integers (1-based meaning: index d of every array is the number d; index 0 unused);
// max_v >= 1.
// Exposes: LinearSieve(n): lp (smallest prime factor), primes, mu, phi for 1..n;
//          build_mobius(n) -> mu; count_divisible_multiples(freq) -> cnt[d] = #values divisible by d;
//          count_coprime_pairs(values) = sum_d mu(d) * C(cnt[d], 2) (unordered pairs i < j);
//          pairs_with_gcd_exactly(values) -> exact[g] = #pairs with gcd exactly g (from the top, no mu).
// Complexity: sieve O(MAX); multiples loops sum_d MAX / d = O(MAX log MAX) (1.4e7 for MAX = 1e6);
// memory a few int arrays of size MAX + 1 (4 MB each at 1e6).
// Main trap: cnt[d] * cnt[d] (ordered pairs, and pairs of an element with itself) instead of C(cnt[d], 2);
// subtracting over primes only (a pair with gcd 6 is removed twice): the weight of d must be mu(d).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/mobius-multiplicative/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/mobius-multiplicative/countingcoprimepairs/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct LinearSieve {
    vector<int> lp, primes, mu, phi;

    explicit LinearSieve(int n) : lp(n + 1, 0), mu(n + 1, 0), phi(n + 1, 0) {
        mu[1] = 1;
        phi[1] = 1;
        for (int i = 2; i <= n; ++i) {
            if (lp[i] == 0) {  // i is prime
                lp[i] = i;
                primes.push_back(i);
                mu[i] = -1;
                phi[i] = i - 1;
            }
            for (int p : primes) {
                if (p > lp[i] || 1LL * i * p > n) break;
                int v = i * p;  // every composite v is reached once: from i = v / lp[v] with p = lp[v]
                lp[v] = p;
                if (p == lp[i]) {  // p^2 divides v
                    mu[v] = 0;
                    phi[v] = phi[i] * p;
                } else {  // p does not divide i: multiplicative step
                    mu[v] = -mu[i];
                    phi[v] = phi[i] * (p - 1);
                }
            }
        }
    }
};

vector<int> build_mobius(int n) { return LinearSieve(n).mu; }

vector<int> count_divisible_multiples(const vector<int>& freq) {
    int max_v = static_cast<int>(freq.size()) - 1;
    vector<int> cnt(max_v + 1, 0);
    for (int d = 1; d <= max_v; ++d)
        for (int multiple = d; multiple <= max_v; multiple += d) cnt[d] += freq[multiple];
    return cnt;
}

long long count_coprime_pairs(const vector<int>& values) {
    int max_v = *max_element(values.begin(), values.end());
    vector<int> freq(max_v + 1, 0);
    for (int x : values) ++freq[x];

    vector<int> mu = build_mobius(max_v);
    vector<int> cnt = count_divisible_multiples(freq);

    long long answer = 0;
    for (int d = 1; d <= max_v; ++d) {
        long long pairs = 1LL * cnt[d] * (cnt[d] - 1) / 2;  // unordered pairs whose gcd is a multiple of d
        answer += mu[d] * pairs;
    }
    return answer;
}

// exact[g] = number of unordered pairs with gcd exactly g: C(cnt[g], 2) minus the exact counts of 2g, 3g, ...
vector<long long> pairs_with_gcd_exactly(const vector<int>& values) {
    int max_v = *max_element(values.begin(), values.end());
    vector<int> freq(max_v + 1, 0);
    for (int x : values) ++freq[x];
    vector<int> cnt = count_divisible_multiples(freq);
    vector<long long> exact(max_v + 1, 0);
    for (int g = max_v; g >= 1; --g) {
        exact[g] = 1LL * cnt[g] * (cnt[g] - 1) / 2;
        for (int k = 2 * g; k <= max_v; k += g) exact[g] -= exact[k];
    }
    return exact;
}

int main() {
    // The worked example of the topic page: 2 3 4 6 9 12 -> 4 coprime pairs; then the CSES sample -> 19.
    cout << count_coprime_pairs({2, 3, 4, 6, 9, 12}) << ' ' << count_coprime_pairs({5, 4, 20, 1, 16, 17, 5, 15}) << '\n';
    LinearSieve s(12);
    for (int d = 1; d <= 12; ++d) cout << s.mu[d] << (d == 12 ? '\n' : ' ');  // 1 -1 -1 0 -1 1 -1 0 0 1 -1 0
    return 0;
}
