// Template: Batcher's odd-even merge sort as a sorting network, plus a 0-1 principle checker.
// Signal: the comparisons must be fixed in advance or done in rounds ("schedule disjoint pairs, then visit", SIMD /
//         GPU sorting, branch-free code), the adversary may swap a compared pair (BOI 2021 The Collection Game),
//         or the depth (number of rounds) is bounded by about log2(n) (log2(n) + 1) / 2.
// Assumes: positions 0..n-1 (0-based: the network is a list of index pairs, as in Knuth and Batcher); a comparator
//          (i, j) with i < j puts the smaller value at i, so the network sorts in increasing order.
// Exposes: batcher_layers(n): the layers; the comparators of one layer touch disjoint positions.
//          apply_network(layers, a): runs it on a vector.
//          sorts_all_01(n, layers): true iff the network sorts every 0-1 input (2^n inputs, n <= 24); by the 0-1
//          principle this is the same as sorting every input.
// Size: for n = 2^k the depth is k (k + 1) / 2 and there are (k^2 - k + 4) 2^(k-2) - 1 comparators; for other n the
//       network of the next power of two is cut (comparators touching positions >= n are dropped), which is still a
//       sorting network because the dropped positions can be thought of as holding +infinity. Depth for n = 500: 45.
// Complexity: O(n log^2 n) to build; applying it is O(n log^2 n) comparisons in log2(n) (log2(n) + 1) / 2 rounds.
// Main trap: a network for one n is not a network for another n unless it is cut from a larger one; the cut only
//            works when every comparator points the same way (true here, false for the textbook bitonic sorter).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parallel-algorithms/

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

using Layer = vector<pair<int, int>>;

vector<Layer> batcher_layers(int n) {
    vector<Layer> layers;
    for (int p = 1; p < n; p <<= 1)          // merge sorted runs of length p into runs of length 2p
        for (int k = p; k >= 1; k >>= 1) {   // comparators at distance k
            Layer layer;
            for (int j = k % p; j + k < n; j += 2 * k)
                for (int i = 0; i < k && i + j + k < n; ++i)
                    if ((i + j) / (2 * p) == (i + j + k) / (2 * p))  // both ends in the same run of length 2p
                        layer.push_back({i + j, i + j + k});
            if (!layer.empty()) layers.push_back(layer);
        }
    return layers;
}

template <class T>
void apply_network(const vector<Layer>& layers, vector<T>& a) {
    for (const Layer& layer : layers)
        for (auto [i, j] : layer)
            if (a[j] < a[i]) swap(a[i], a[j]);
}

bool sorts_all_01(int n, const vector<Layer>& layers) {
    for (uint32_t x = 0; x < (1u << n); ++x) {  // bit i = the value at position i
        uint32_t y = x;
        for (const Layer& layer : layers)
            for (auto [i, j] : layer)
                if ((y >> i & 1) && !(y >> j & 1)) y ^= (1u << i) | (1u << j);  // a 1 before a 0: swap them
        int ones = __builtin_popcount(y);
        if (y != (ones == 0 ? 0u : ((1u << ones) - 1) << (n - ones))) return false;  // sorted = zeros, then ones
    }
    return true;
}

int main() {
    for (int n : {4, 8, 500}) {
        vector<Layer> L = batcher_layers(n);
        size_t comparators = 0;
        for (const Layer& layer : L) comparators += layer.size();
        cout << "n = " << n << ": depth " << L.size() << ", comparators " << comparators << '\n';
    }
    // n = 4: depth 3, comparators 5;  n = 8: depth 6, comparators 19;  n = 500: depth 45, comparators 9511
    vector<Layer> four = batcher_layers(4);  // keep it in a variable: a range-for over batcher_layers(4)[2] dangles
    for (auto [i, j] : four[2]) cout << '(' << i << ',' << j << ") ";
    cout << '\n';  // the last layer for n = 4: (1,2)
    return 0;
}
