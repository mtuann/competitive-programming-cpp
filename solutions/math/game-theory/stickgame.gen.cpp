// Test generator for CSES 1729 Stick Game (1 <= n <= 10^6, 1 <= k <= 100, 1 <= p_i <= n, the p_i distinct and
// one of them is 1). Prints "n k" and the k moves.
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  n <= 30, k <= 4 distinct moves in 1..min(n, 8), 1 among them, in random order
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^6, k = 100; shape by seed % 3: 0 the move 1 and 99 random distinct moves in 2..n,
//          1 the moves 1..100 (sg = x mod 101), 2 the move 1 and the even moves 2, 4, .., 198
// Edge cases:
//   1. n = 1, P = {1}: W
//   2. P = {1}: plain parity WLWL..
//   3. P = {1, 2, 3}: L exactly at multiples of 4 (Nim Game II)
//   4. the CSES sample P = {1, 3, 4}, n = 10
//   5. P = {1, n}: the big move matters only for the last heap
//   6. moves given in decreasing order 5 3 1
//   7. P = {1, 2, 4, 8}: no move is a multiple of 3, so L exactly at multiples of 3
//   8. n = 4 with every move 1..4 allowed, in shuffled order: W everywhere
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<int>& p) {
    cout << n << ' ' << p.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
}

vector<int> pick(int k, int hi) {  // k distinct values in 1..hi
    vector<int> all(hi);
    iota(all.begin(), all.end(), 1);
    shuffle(all.begin(), all.end(), rng);
    all.resize(k);
    return all;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {1}); return true;
        case 2: print(12, {1}); return true;
        case 3: print(17, {1, 2, 3}); return true;
        case 4: print(10, {1, 3, 4}); return true;
        case 5: print(7, {1, 7}); return true;
        case 6: print(20, {5, 3, 1}); return true;
        case 7: print(20, {1, 2, 4, 8}); return true;
        case 8: print(4, {4, 2, 1, 3}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 1000000, shape = seed % 3;
        vector<int> p;
        if (shape == 0) {
            p = pick(99, n - 1);
            for (int& s : p) ++s;  // 99 distinct moves in 2..n
            p.push_back(1);
            shuffle(p.begin(), p.end(), rng);
        }
        if (shape == 1) for (int s = 1; s <= 100; ++s) p.push_back(s);
        if (shape == 2) {
            p.push_back(1);
            for (int s = 2; s <= 198; s += 2) p.push_back(s);
        }
        print(n, p);
        return 0;
    }
    int n = rnd(1, 30);
    int hi = min(n, 8);
    vector<int> p = pick(rnd(1, min(4, hi)), hi);
    if (find(p.begin(), p.end(), 1) == p.end()) p[rnd(0, p.size() - 1)] = 1;
    print(n, p);
    return 0;
}
