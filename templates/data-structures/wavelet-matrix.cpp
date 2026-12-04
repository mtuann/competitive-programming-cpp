// Template: wavelet matrix on rank/select bitvectors (static range k-th smallest / counting by value)
// Signal: the wavelet-tree queries with large n (2e5 to 5e5) where memory and constant factor matter:
// one bit per element per level instead of one int.
// Assumes: positions 1-based, inclusive ranges [l, r] (a[0] unused, a.size() = n + 1); k is 1-based,
// 1 <= k <= r - l + 1; no updates. Values are compressed to ranks 0..sigma-1 inside.
// Exposes: BitVector (rank1, rank0, select1), WaveletMatrix(a), kth(l, r, k), count_leq(l, r, x),
// count_equal(l, r, x).
// Complexity: O(n log sigma) build, O(log sigma) per query; memory about n log sigma bits plus
// n log sigma / 2 bits of block counts (a 32-bit count per 64-bit word).
// Main trap: level d splits on bit (LOG - 1 - d) of the rank, and the ones of level d start at zeros[d]
// in level d + 1, not at the position of their parent.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/wavelet-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/wavelet-tree/rangekthsmallest/

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

// Bits b[0..n-1]; rank1(i) = ones in b[0..i-1] in O(1): a stored count per 64-bit word plus one popcount.
struct BitVector {
    vector<uint64_t> word;
    vector<int> before;  // before[w] = ones in words 0..w-1

    explicit BitVector(int n = 0) : word(n / 64 + 1, 0), before(n / 64 + 2, 0) {}
    void set(int i) { word[i >> 6] |= 1ULL << (i & 63); }
    void build() {
        for (size_t w = 0; w < word.size(); ++w) before[w + 1] = before[w] + __builtin_popcountll(word[w]);
    }
    int rank1(int i) const { return before[i >> 6] + __builtin_popcountll(word[i >> 6] & ((1ULL << (i & 63)) - 1)); }
    int rank0(int i) const { return i - rank1(i); }
    // Position (0-based) of the k-th one, k >= 1; binary search on the word counts, then scan one word.
    int select1(int k) const {
        int w = int(lower_bound(before.begin(), before.end(), k) - before.begin()) - 1;
        uint64_t x = word[w];
        for (int need = k - before[w]; --need > 0;) x &= x - 1;  // drop the lowest ones
        return w * 64 + __builtin_ctzll(x);
    }
};

struct WaveletMatrix {
    int n = 0, LOG = 1;
    vector<long long> vals;  // rank -> value
    vector<BitVector> bv;    // bv[d] = bit (LOG - 1 - d) of each rank, in level-d order
    vector<int> zeros;       // zeros[d] = number of 0 bits on level d

    explicit WaveletMatrix(const vector<long long> &a) : n((int)a.size() - 1) {
        vals.assign(a.begin() + 1, a.end());
        sort(vals.begin(), vals.end());
        vals.erase(unique(vals.begin(), vals.end()), vals.end());
        while ((1 << LOG) <= (int)vals.size()) ++LOG;
        vector<int> cur(n), nxt(n);
        for (int i = 0; i < n; ++i) cur[i] = int(lower_bound(vals.begin(), vals.end(), a[i + 1]) - vals.begin());
        bv.assign(LOG, BitVector(n));
        zeros.assign(LOG, 0);
        for (int d = 0; d < LOG; ++d) {
            int bit = LOG - 1 - d, z = 0;
            for (int i = 0; i < n; ++i)
                if (cur[i] >> bit & 1) bv[d].set(i);
                else ++z;
            bv[d].build();
            zeros[d] = z;
            int p0 = 0, p1 = z;  // stable: zeros first, then ones
            for (int i = 0; i < n; ++i) nxt[(cur[i] >> bit & 1) ? p1++ : p0++] = cur[i];
            swap(cur, nxt);
        }
    }

    // The k-th smallest value of a[l..r].
    long long kth(int l, int r, int k) const {
        int L = l - 1, R = r, rank = 0;  // half-open [L, R) inside each level
        for (int d = 0; d < LOG; ++d) {
            int z = bv[d].rank0(R) - bv[d].rank0(L);
            if (k <= z) {
                L = bv[d].rank0(L), R = bv[d].rank0(R);
            } else {
                k -= z, rank |= 1 << (LOG - 1 - d);
                L = zeros[d] + bv[d].rank1(L), R = zeros[d] + bv[d].rank1(R);
            }
        }
        return vals[rank];
    }

    int count_leq(int l, int r, long long x) const {
        return count_less_rank(l, r, int(upper_bound(vals.begin(), vals.end(), x) - vals.begin()));
    }

    int count_equal(int l, int r, long long x) const {
        int t = int(lower_bound(vals.begin(), vals.end(), x) - vals.begin());
        if (t == (int)vals.size() || vals[t] != x) return 0;
        return count_less_rank(l, r, t + 1) - count_less_rank(l, r, t);
    }

private:
    // How many ranks in a[l..r] are < t (0 <= t <= sigma < 2^LOG).
    int count_less_rank(int l, int r, int t) const {
        int L = l - 1, R = r, res = 0;
        if (L >= R) return 0;
        for (int d = 0; d < LOG; ++d) {
            if (t >> (LOG - 1 - d) & 1) {
                res += bv[d].rank0(R) - bv[d].rank0(L);  // same prefix, bit 0 < bit 1
                L = zeros[d] + bv[d].rank1(L), R = zeros[d] + bv[d].rank1(R);
            } else {
                L = bv[d].rank0(L), R = bv[d].rank0(R);
            }
        }
        return res;
    }
};

int main() {
    // Library Checker range_kth_smallest sample: a = 1 4 0 1 3, queries converted to 1-based [l, r], k.
    WaveletMatrix wm({0, 1, 4, 0, 1, 3});
    cout << wm.kth(1, 5, 3) << ' ' << wm.kth(2, 3, 2) << ' ' << wm.kth(4, 4, 1) << '\n';  // 1 4 1
    cout << wm.count_leq(1, 5, 1) << ' ' << wm.count_equal(1, 5, 1) << '\n';              // 3 2
    return 0;
}
