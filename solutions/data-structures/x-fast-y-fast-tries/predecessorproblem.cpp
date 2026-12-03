// Problem: Predecessor Problem
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/predecessor_problem
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/x-fast-y-fast-tries/predecessorproblem/
// Idea: N <= 1e7 is a small universe, so a 64-ary bitset tree (4 levels, 1.3 MB) answers every
// query with a few word operations. The initial 0/1 string is loaded key by key.

#include <cstdint>
#include <cstdio>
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
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    static char t[10000001 + 8];
    scanf("%s", t);
    FastSet s(n);
    for (int i = 0; i < n; i++)
        if (t[i] == '1') s.insert(i);
    while (q--) {
        int c, k;
        scanf("%d %d", &c, &k);
        if (c == 0) s.insert(k);
        else if (c == 1) s.erase(k);
        else if (c == 2) printf("%d\n", s.contains(k) ? 1 : 0);
        else if (c == 3) printf("%d\n", s.next_ge(k));
        else printf("%d\n", s.prev_le(k));
    }
    return 0;
}
