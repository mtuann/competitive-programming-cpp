// Template: bit tricks (one integer = one subset of {0, 1, ..., k-1})
// Use when the state is "which of k small items are chosen" (k <= ~25), or the statement talks about
// xor, parity, powers of two, or subset relations.
// Signal: n <= 20 and "choose a subset / split into two groups"; dp[mask]; "every submask of".
// Assumes: bit i of a mask means "item i is in the set"; bits are numbered from 0 (least significant).
// Exposes: has_bit / with_bit / without_bit / toggle_bit, lowbit, popcount, lowest_index,
//          subset_sums (sum[mask] for all 2^k masks in O(2^k)), for_each_submask (2^popcount(mask) calls).
// Complexity: O(1) per primitive; O(2^k) for subset_sums; O(3^k) for "every submask of every mask".
// Main trap: writing 1 << i with i >= 31 (int overflow, use 1ULL); forgetting parentheses
//            ((m >> i) & 1, (a & b) == c); lowest_index(0) is undefined.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/bit-tricks/

#include <iostream>
#include <vector>

using namespace std;

using u64 = unsigned long long;

// Single-bit operations. 1ULL keeps the shift in 64 bits, so i may be 0..63.
inline bool has_bit(u64 m, int i) { return (m >> i) & 1ULL; }
inline u64 with_bit(u64 m, int i) { return m | (1ULL << i); }
inline u64 without_bit(u64 m, int i) { return m & ~(1ULL << i); }
inline u64 toggle_bit(u64 m, int i) { return m ^ (1ULL << i); }

// Lowest set bit as a value (12 = 1100b -> 4 = 100b); 0 for m = 0.
// Unsigned negation is well defined: -m == ~m + 1 (mod 2^64).
inline u64 lowbit(u64 m) { return m & -m; }
inline int popcount(u64 m) { return __builtin_popcountll(m); }
// Index of the lowest set bit (12 -> 2). Undefined for m = 0.
inline int lowest_index(u64 m) { return __builtin_ctzll(m); }

// sum[mask] = sum of w[i] over the bits i of mask, for every mask in [0, 2^k), in O(2^k).
// Each mask reuses the mask without its lowest bit, which is smaller and already computed.
vector<long long> subset_sums(const vector<long long> &w) {
    int k = static_cast<int>(w.size());
    vector<long long> sum(size_t(1) << k, 0);
    for (u64 mask = 1; mask < (u64(1) << k); ++mask) {
        u64 low = lowbit(mask);
        sum[mask] = sum[mask ^ low] + w[lowest_index(low)];
    }
    return sum;
}

// Calls f(sub) for every submask sub of mask, in decreasing order, ending with 0.
template <class F>
void for_each_submask(u64 mask, F f) {
    for (u64 sub = mask;; sub = (sub - 1) & mask) {
        f(sub);
        if (sub == 0) break;
    }
}

int main() {
    // Apple Division sample: weights 3 2 7 4 1, best split differs by 1.
    vector<long long> w = {3, 2, 7, 4, 1};
    vector<long long> sum = subset_sums(w);
    long long total = sum.back(), best = total;
    for (size_t mask = 0; mask < sum.size(); ++mask) {
        long long diff = total - 2 * sum[mask];
        best = min(best, diff < 0 ? -diff : diff);
    }
    cout << best << '\n';                                  // 1
    for_each_submask(11, [](u64 s) { cout << s << ' '; });  // 11 10 9 8 3 2 1 0
    cout << '\n';
    return 0;
}
