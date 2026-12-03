// Template: subset sums with a bitset (reach |= reach << s), equal sizes grouped and split into 1, 2, 4, ... copies
// Signal: only "which sums can a sub-multiset of the item sizes make?" matters, the sum bound S makes an O(n * S)
//         bool DP too slow, but S / 64 words per item fits; the sizes often sum to S (component sizes).
// Assumes: bit x (0-based, bit 0 = least significant) means "sum x is reachable"; sums 0..max_sum, sum 0 starts
//          reachable; sizes are integers, sizes <= 0 and > max_sum are ignored; sums above max_sum are dropped.
// Exposes: DynamicBitsetReachability(max_sum) with or_shift_left(s) (one item of size s), add_copies(s, c)
//          (c items of size s by binary splitting), test(x), reachable_values(from);
//          subset_sums(sizes, max_sum): every size once, grouped by value.
// Complexity: or_shift_left O(S / 64) with S = max_sum + 1; subset_sums O(n + S + pieces * S / 64), where
//             pieces = sum over distinct sizes s of ceil(log2(c_s + 1)) <= 3.42 * sqrt(2 * total) when the
//             sizes sum to total. Memory: S / 64 words plus S counters.
// Main trap: shifting right instead of left, a bitset one bit too short (sum = max_sum must exist), splitting
//            c copies into 1, 2, 4, ... without the remainder (makes counts above c possible).
// Demo input: none (sizes 2 3 5, bound 10; then sizes 1 1 1 1 1 10, bound 15, are fixed in main).
// Demo output: two lines: "2 3 5 7 8 10" and "1 2 3 4 5 10 11 12 13 14 15".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/bit-parallelism/
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/knapsack-family/
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

struct DynamicBitsetReachability {
    int max_index;
    vector<uint64_t> words;  // bit x lives in words[x / 64], position x % 64

    explicit DynamicBitsetReachability(int max_sum) : max_index(max_sum), words(max_sum / 64 + 1, 0) {
        words[0] = 1;  // sum 0 is reachable: take nothing
    }

    void trim_tail() {  // clear the bits above max_index in the last word
        int used_bits = max_index % 64 + 1;
        if (used_bits < 64) words.back() &= (1ULL << used_bits) - 1;
    }

    // One item of size s: reach |= reach << s. Bits move up by s; bits pushed past max_index are dropped.
    void or_shift_left(long long s) {
        if (s <= 0 || s > max_index) return;
        int whole = (int)(s / 64), offset = (int)(s % 64);
        for (int i = (int)words.size() - 1; i >= whole; --i) {  // from the top: only lower words are read
            uint64_t moved = words[i - whole] << offset;
            if (offset != 0 && i - whole - 1 >= 0) moved |= words[i - whole - 1] >> (64 - offset);
            words[i] |= moved;
        }
        trim_tail();
    }

    // c items of size s: pieces of 1, 2, 4, ... copies, the last one smaller; any count 0..c stays possible.
    void add_copies(long long s, long long c) {
        for (long long p = 1; c > 0; p *= 2) {
            long long take = min(p, c);
            or_shift_left(take * s);
            c -= take;
        }
    }

    bool test(int x) const {
        if (x < 0 || x > max_index) return false;
        return (words[x / 64] >> (x % 64)) & 1;
    }

    vector<int> reachable_values(int from = 1) const {
        vector<int> result;
        for (int x = max(0, from); x <= max_index; ++x)
            if (test(x)) result.push_back(x);
        return result;
    }
};

// All subset sums (up to max_sum) of the multiset `sizes`: equal sizes are grouped, then split.
DynamicBitsetReachability subset_sums(const vector<int> &sizes, int max_sum) {
    vector<long long> cnt(max_sum + 1, 0);
    for (int s : sizes)
        if (s >= 1 && s <= max_sum) cnt[s]++;
    DynamicBitsetReachability reach(max_sum);
    for (int s = 1; s <= max_sum; ++s)
        if (cnt[s] > 0) reach.add_copies(s, cnt[s]);
    return reach;
}

void print_sums(const vector<int> &sums) {
    for (size_t i = 0; i < sums.size(); ++i) cout << sums[i] << (i + 1 < sums.size() ? ' ' : '\n');
}

int main() {
    DynamicBitsetReachability reach(10);
    for (int s : {2, 3, 5}) reach.or_shift_left(s);
    print_sums(reach.reachable_values(1));                        // 2 3 5 7 8 10

    print_sums(subset_sums({1, 1, 1, 1, 1, 10}, 15).reachable_values(1));  // 1..5 and 10..15
    return 0;
}
