// Template: bitset reachability with shift-OR (subset sums up to max_index)
// Signal: a 0/1 knapsack or subset-sum where only "is this sum reachable?" matters, and the sum bound S
//         makes an O(n * S) bool DP too slow but O(n * S / 64) fits.
// Assumes: non-negative integer weights; reachable sums are 0..max_index (bit x = sum x is reachable), sum 0 starts
//          reachable; sums above max_index are dropped (trim_tail), so set max_index to the real bound.
// Exposes: DynamicBitsetReachability(max_index) with or_shift_left(w) (add one item of weight w), test(x),
//          reachable_values(from).
// Complexity: O(S / 64) per item, O(S / 64) words of memory, S = max_index + 1.
// Main trap: shifting the wrong way or forgetting to clear bits past max_index, which leaks impossible sums;
//            the size is chosen at run time, so std::bitset<N> is not needed.
// Demo input: none (weights 2 3 5, bound 10 are fixed in main).
// Demo output: the reachable non-zero sums, space separated: 2 3 5 7 8 10.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/bit-parallelism/
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/knapsack-family/
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

struct DynamicBitsetReachability {
    int max_index;
    vector<uint64_t> words;

    explicit DynamicBitsetReachability(int max_index_)
        : max_index(max_index_), words((max_index_ >> 6) + 1, 0) {
        words[0] = 1ULL;  // sum 0 is reachable.
        trim_tail();
    }

    void trim_tail() {
        int used_bits = (max_index & 63) + 1;
        if (used_bits == 64) return;
        words.back() &= ((1ULL << used_bits) - 1ULL);
    }

    void or_shift_left(int shift) {
        if (shift <= 0) return;
        int whole = shift >> 6;
        int offset = shift & 63;
        for (int i = static_cast<int>(words.size()) - 1; i >= 0; --i) {
            uint64_t shifted = 0;
            int from = i - whole;
            if (from >= 0) {
                shifted |= words[from] << offset;
                if (offset != 0 && from - 1 >= 0) {
                    shifted |= words[from - 1] >> (64 - offset);
                }
            }
            words[i] |= shifted;
        }
        trim_tail();
    }

    bool test(int index) const {
        if (index < 0 || index > max_index) return false;
        return (words[index >> 6] >> (index & 63)) & 1ULL;
    }

    vector<int> reachable_values(int from = 1) const {
        vector<int> result;
        for (int x = max(0, from); x <= max_index; ++x) {
            if (test(x)) result.push_back(x);
        }
        return result;
    }
};

int main() {
    vector<int> weights = {2, 3, 5};
    int max_sum = 10;
    DynamicBitsetReachability reachable(max_sum);
    for (int w : weights) reachable.or_shift_left(w);

    vector<int> sums = reachable.reachable_values(1);
    for (size_t i = 0; i < sums.size(); ++i) {
        if (i) cout << ' ';
        cout << sums[i];
    }
    cout << '\n';
    return 0;
}
