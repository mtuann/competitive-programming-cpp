// Test generator for Kattis S-Nim (1 <= k <= 100, 1 <= s_i <= 10000, 1 <= m <= 100, 1 <= l <= 100, 0 <= h_i <= 10000).
// Prints "k s_1 .. s_k", m, then m lines "l h_1 .. h_l".
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  k <= 3 moves in 1..6, m <= 4 positions of l <= 3 heaps in 0..9 (the brute force searches whole positions)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    k = 100, m = 100, l = 100, heaps up to 10000; shape by seed % 3: 0 random moves in 1..10000,
//          1 the moves 1..100 (values up to 100, the mex bound is reached), 2 moves 1, 2, 4, .., plus random
// Edge cases:
//   1. every heap 0: no move at all, L
//   2. every move larger than every heap: L although the heaps are not empty
//   3. S = {1}: plain parity, sg[x] = x mod 2
//   4. S = {1, 2, 3}: sg[x] = x mod 4 (Nim Game II)
//   5. two heaps with the same nonzero value: xor 0, L
//   6. duplicate moves in S (2 2 5)
//   7. one heap per position (l = 1), every heap size 0..9
//   8. S = {2, 5} with heaps 2 and 3: two winning heaps whose sum is losing
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int>& S, const vector<vector<int>>& pos) {
    cout << S.size();
    for (int s : S) cout << ' ' << s;
    cout << '\n' << pos.size() << '\n';
    for (auto& p : pos) {
        cout << p.size();
        for (int h : p) cout << ' ' << h;
        cout << '\n';
    }
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 2}, {{0}, {0, 0, 0}}); return true;
        case 2: print({7, 9}, {{3, 6}, {6}, {1, 2, 5}}); return true;
        case 3: print({1}, {{1}, {2}, {3, 4}, {5, 5, 1}}); return true;
        case 4: print({1, 2, 3}, {{4}, {5}, {8, 3}, {7, 6, 1}}); return true;
        case 5: print({1, 3, 4}, {{6, 6}, {9, 9}, {2, 2, 5, 5}}); return true;
        case 6: print({2, 2, 5}, {{5, 7}, {2, 4, 7}}); return true;
        case 7: {
            vector<vector<int>> pos;
            for (int h = 0; h <= 9; ++h) pos.push_back({h});
            print({2, 3}, pos);
            return true;
        }
        case 8: print({2, 5}, {{2}, {3}, {2, 3}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> S;
    vector<vector<int>> pos;
    if (mode == "max") {
        int shape = seed % 3;
        for (int i = 0; i < 100; ++i)
            S.push_back(shape == 1 ? i + 1 : shape == 2 && i < 14 ? 1 << i : (int)rnd(1, 10000));
        for (int i = 0; i < 100; ++i) {
            vector<int> p(100);
            for (int& h : p) h = (int)rnd(0, 10000);
            pos.push_back(p);
        }
    } else {
        int k = (int)rnd(1, 3), m = (int)rnd(1, 4);
        for (int i = 0; i < k; ++i) S.push_back((int)rnd(1, 6));
        for (int i = 0; i < m; ++i) {
            vector<int> p(rnd(1, 3));
            for (int& h : p) h = (int)rnd(0, 9);
            pos.push_back(p);
        }
    }
    print(S, pos);
    return 0;
}
