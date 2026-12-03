// Template: inclusion-exclusion over subsets (count numbers divisible by at least one a[i])
// Signal: "at least one of", "none of", "divisible by one of these k numbers", k <= about 20.
// Assumes: 1 <= n <= 1e18; a is a 0-based vector of k <= 25 values a[i] >= 1 (not necessarily prime or
//          distinct); subset = bitmask over the indices, bit i set = a[i] chosen (bit 0 = a[0]).
// Exposes: count_multiples_any(n, a) = #{x in [1, n] : some a[i] divides x}.
// Complexity: O(2^k * k * log) time (a gcd per element), O(1) extra memory.
// Main trap: an lcm (or product) that overflows before it is compared with n. The running total is
//            __int128: partial sums are not bounded by n (they reach 2n for a = {1, 1, 4}); only the
//            final answer is in [0, n].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/inclusion-exclusion/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/inclusion-exclusion/primemultiples/

#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

long long count_multiples_any(long long n, const vector<long long>& a) {
    int k = (int)a.size();
    __int128 total = 0;
    for (int mask = 1; mask < (1 << k); ++mask) {
        long long l = 1;                                   // lcm of the chosen a[i], or n + 1 once > n
        for (int i = 0; i < k && l <= n; ++i) {
            if (!(mask >> i & 1)) continue;
            long long step = a[i] / gcd(l, a[i]);          // lcm(l, a[i]) = l * step
            if (l > n / step) l = n + 1;                   // lcm > n: no multiple in [1, n]
            else l *= step;
        }
        long long cnt = n / l;                             // |A_i1 ∩ ... ∩ A_it| = floor(n / lcm)
        if (__builtin_popcount(mask) & 1) total += cnt;    // odd subset: add
        else total -= cnt;                                 // even subset: subtract
    }
    return (long long)total;
}

int main() {
    cout << count_multiples_any(20, {2, 5}) << '\n';     // 12
    cout << count_multiples_any(20, {2, 3, 5}) << '\n';  // 14
    cout << count_multiples_any(20, {4, 6}) << '\n';     // 5 + 3 - 1 (lcm 12) = 7
    return 0;
}
