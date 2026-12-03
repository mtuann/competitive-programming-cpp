// Problem: Prime Multiples
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2185
// Topic: inclusion-exclusion over subsets, overflow-safe products
// Idea: for each non-empty subset of the primes, floor(n / product) numbers are divisible by all of them;
//       add odd-sized subsets, subtract even-sized ones. Stop a product as soon as it would exceed n.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/inclusion-exclusion/primemultiples/

#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

long long count_multiples_any(long long n, const vector<long long>& a) {   // templates/combinatorics/inclusion-exclusion-multiples.cpp
    int k = (int)a.size();
    __int128 total = 0;
    for (int mask = 1; mask < (1 << k); ++mask) {
        long long l = 1;
        for (int i = 0; i < k && l <= n; ++i) {
            if (!(mask >> i & 1)) continue;
            long long step = a[i] / gcd(l, a[i]);
            if (l > n / step) l = n + 1;
            else l *= step;
        }
        long long cnt = n / l;
        if (__builtin_popcount(mask) & 1) total += cnt;
        else total -= cnt;
    }
    return (long long)total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    int k;
    cin >> n >> k;
    vector<long long> a(k);
    for (long long& x : a) cin >> x;

    cout << count_multiples_any(n, a) << '\n';
    return 0;
}
