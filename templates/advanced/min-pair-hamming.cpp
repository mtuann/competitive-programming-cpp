// Template: engineer an all-pairs scan: pack each bit string into one machine word, compare pairs with xor + popcount
//           in a flat, branch-light inner loop the compiler can vectorize, and time variants with one clock.
// Signal: "minimum / maximum / count over all pairs" with n up to a few 1e4 and short keys (k <= 64 bits);
//         an O(n^2) idea that is right but too slow by a constant factor when written over strings.
// Assumes: strings 0..n-1 (0-based), every string of the same length k <= 64 over '0' / '1'; n >= 2 for min_pair_hamming.
// Exposes: pack_bits(s)                    the string as a 64-bit mask (bit i = s[i])
//          min_pair_hamming(masks)         min over i < j of popcount(masks[i] ^ masks[j]), O(n^2) word operations
//          min_pair_hamming_strings(v)     the same on the strings themselves, O(n^2 k): the slow reference
//          Timer                           seconds since construction, for one benchmark at a time
// Complexity: n = 2e4 gives 2e8 pairs: 0.05 s for the packed scan at -O2, 3.3 s for the string scan (measured on arm64 with
//             Apple clang 21, see the topic page; measure on your judge).
// Main trap: benchmarking a debug (-O0) build, changing two things at once, and assuming a target pragma (popcnt, avx2)
//            exists on the judge: on x86 without -mpopcnt, __builtin_popcount is a library call, not one instruction.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/algorithm-engineering/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/algorithm-engineering/hammingdistance/

#include <algorithm>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

uint64_t pack_bits(const string& s) {
    uint64_t mask = 0;
    for (size_t i = 0; i < s.size(); ++i)
        if (s[i] == '1') mask |= uint64_t(1) << i;      // bit i = character i
    return mask;
}

int min_pair_hamming(const vector<uint64_t>& masks) {
    int n = (int)masks.size(), best = 64;
    for (int i = 0; i + 1 < n && best > 0; ++i) {       // stop early: 0 cannot be beaten
        uint64_t x = masks[i];
        int row = 64;
        for (int j = i + 1; j < n; ++j)                 // flat, no branch but the min: vectorizes
            row = min(row, __builtin_popcountll(x ^ masks[j]));
        best = min(best, row);
    }
    return best;
}

int min_pair_hamming_strings(const vector<string>& v) {
    int n = (int)v.size(), best = 1 << 30;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            int d = 0;
            for (size_t c = 0; c < v[i].size(); ++c) d += v[i][c] != v[j][c];
            best = min(best, d);
        }
    return best;
}

struct Timer {
    chrono::steady_clock::time_point start = chrono::steady_clock::now();
    double seconds() const { return chrono::duration<double>(chrono::steady_clock::now() - start).count(); }
};

int main() {
    vector<string> v = {"110111", "001000", "100001", "101000", "101110"};   // CSES sample
    vector<uint64_t> masks;
    for (const string& s : v) masks.push_back(pack_bits(s));
    cout << min_pair_hamming(masks) << ' ' << min_pair_hamming_strings(v) << '\n';   // 1 1
    return 0;
}
