// Problem: Hamming Distance
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2136
// Topic: algorithm engineering (same O(n^2) pair scan, a better representation)
// Idea: n <= 2e4 bit strings of length k <= 30. All pairs is 2e8 comparisons: too slow over strings (k character
//       compares each), fast over packed words: one xor and one popcount per pair in a flat inner loop.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/algorithm-engineering/hammingdistance/

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<uint32_t> masks(n);
    string s;
    for (int i = 0; i < n; ++i) {
        cin >> s;
        uint32_t m = 0;
        for (int c = 0; c < k; ++c)
            if (s[c] == '1') m |= uint32_t(1) << c;     // bit c = character c
        masks[i] = m;
    }
    int best = k;
    for (int i = 0; i + 1 < n && best > 0; ++i) {       // 0 cannot be beaten: stop
        uint32_t x = masks[i];
        int row = k;
        for (int j = i + 1; j < n; ++j) row = min(row, __builtin_popcount(x ^ masks[j]));
        best = min(best, row);
    }
    cout << best << '\n';
    return 0;
}
