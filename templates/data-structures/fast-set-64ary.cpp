// Template: 64-ary bitset tree ("fast set"), an ordered set of integers in [0, n)
// Signal: integer keys below n <= about 1e8 (the memory is n / 8 bytes), and only membership,
// insert, erase, successor and predecessor are needed, as fast as possible.
// Assumes: keys are 0-based integers in [0, n), 1 <= n < 2^31; insert of a present key and erase of
// a missing key do nothing; queries need 0 <= i < n (next_ge also accepts i = n); -1 means "none".
// Exposes: FastSet(n) with contains, insert, erase, next_ge (smallest >= i), prev_le (largest <= i).
// Complexity: O(log_64 n) word operations per call (4 levels for n = 1e7), worst case, no hashing;
// memory about n / 8 * 64 / 63 bytes (1.27 MB for n = 1e7).
// Layout: level 0 has one bit per key; bit j of level h + 1 is set iff word j of level h is
// non-zero. It is a van Emde Boas tree cut into fixed 64-way levels: each node is one word, and
// "find the next set bit inside a node" is one count-trailing-zeros instruction.
// Main trap: next_ge(i) and prev_le(i) include i itself; for the strict neighbor ask next_ge(i + 1) or prev_le(i - 1).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/x-fast-y-fast-tries/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/x-fast-y-fast-tries/predecessorproblem/

#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

struct FastSet {
    int n, lg;
    vector<vector<uint64_t>> a;  // a[0]: one bit per key; a[h + 1]: one bit per word of a[h]

    explicit FastSet(int n) : n(n) {
        int m = n;
        do {
            a.push_back(vector<uint64_t>((m + 63) >> 6));
            m = (m + 63) >> 6;
        } while (m > 1);
        lg = (int)a.size();
    }

    bool contains(int i) const { return a[0][i >> 6] >> (i & 63) & 1; }

    void insert(int i) {
        for (int h = 0; h < lg; h++) {
            a[h][i >> 6] |= 1ULL << (i & 63);
            i >>= 6;
        }
    }

    void erase(int i) {
        for (int h = 0; h < lg; h++) {
            a[h][i >> 6] &= ~(1ULL << (i & 63));
            if (a[h][i >> 6]) break;  // the word still has keys: the levels above stay set
            i >>= 6;
        }
    }

    int next_ge(int i) const {
        for (int h = 0; h < lg; h++) {
            if ((i >> 6) == (int)a[h].size()) break;
            uint64_t d = a[h][i >> 6] >> (i & 63);
            if (!d) {  // nothing at or after i in this word: continue from the next word, one level up
                i = (i >> 6) + 1;
                continue;
            }
            i += __builtin_ctzll(d);
            for (int g = h - 1; g >= 0; g--) {  // go down, always to the first set bit
                i <<= 6;
                i += __builtin_ctzll(a[g][i >> 6]);
            }
            return i;
        }
        return -1;
    }

    int prev_le(int i) const {
        for (int h = 0; h < lg; h++) {
            if (i == -1) break;
            uint64_t d = a[h][i >> 6] << (63 - (i & 63));
            if (!d) {  // nothing at or before i in this word: continue from the previous word, one level up
                i = (i >> 6) - 1;
                continue;
            }
            i -= __builtin_clzll(d);
            for (int g = h - 1; g >= 0; g--) {  // go down, always to the last set bit
                i <<= 6;
                i += 63 - __builtin_clzll(a[g][i >> 6]);
            }
            return i;
        }
        return -1;
    }
};

int main() {
    FastSet s(1000);
    for (int x : {3, 70, 500, 999}) s.insert(x);
    s.erase(70);
    cout << s.next_ge(4) << ' ' << s.prev_le(499) << ' ' << s.next_ge(1000) << ' ' << s.prev_le(2) << '\n';
    return 0;  // prints 500 3 -1 -1
}
