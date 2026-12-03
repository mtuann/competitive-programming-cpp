// Test generator for Codeforces Gym 102156D Pick Your Own Nim: 0 <= n <= 60 heaps of Alice,
// 1 <= m <= 60 boxes of Bob with 1 <= k_i <= 5000 heaps each, at most 5000 heaps in all boxes
// together, every size in [1, 2^60 - 1].
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 0..3, m 1..4, k_i 1..3; by seed % 3: sizes in 1..7 (3 bits: often -1), 1..15, or
//          sizes built from 5 random 60-bit vectors (large numbers, few dimensions)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    5000 heaps in Bob's boxes; sizes are xor combinations of 60 random independent 60-bit
//          vectors e_0..e_59; by seed % 3:
//            0  n = 0, m = 60, random sizes (almost any pick wins)
//            1  n = 20 (e_0..e_19), m = 40, box j holds combinations of e_0..e_(20+j), one of them
//               with e_(20+j) (a winning pick exists, but most heaps are traps that need exchanges)
//            2  as 1, but every heap avoids e_59: 60 vectors in 59 dimensions, so -1 is found only
//               after the full search
// Edge cases:
//   1. statement sample 1 (-1)
//   2. statement sample 2 (a pick exists, e.g. 1 6)
//   3. n = 0, m = 1, k = 1 (the single heap wins)
//   4. Alice's heaps are already dependent (two equal heaps): -1 whatever Bob picks
//   5. n = 60 (the powers of two), m = 1: any 61 vectors in 60 bits are dependent, -1
//   6. n = 0, m = 60, box i holds only 2^i (sizes up to 2^59; the unique pick)
//   7. greedy trap: box 1 = {1, 2}, box 2 = {1}; picking 1 first blocks box 2 (needs an exchange)
//   8. a box repeats one size, and two boxes share sizes
//   9. size 2^60 - 1 (the largest)
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
using u64 = uint64_t;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const u64 FULL = (1ULL << 60) - 1;

void print(const vector<u64> &alice, const vector<vector<u64>> &boxes) {
    string out = to_string(alice.size()) + "\n";
    for (size_t i = 0; i < alice.size(); ++i) out += to_string(alice[i]) + (i + 1 < alice.size() ? " " : "\n");
    out += to_string(boxes.size()) + "\n";
    for (auto &box : boxes) {
        out += to_string(box.size());
        for (u64 v : box) out += " " + to_string(v);
        out += "\n";
    }
    fputs(out.c_str(), stdout);
}

// count random 60-bit vectors that are linearly independent over GF(2)
vector<u64> independent(int count) {
    vector<u64> res, basis(60, 0);
    while ((int)res.size() < count) {
        u64 v = rng() & FULL, w = v;
        for (int bit = 59; bit >= 0 && w; --bit)
            if (w >> bit & 1) {
                if (!basis[bit]) { basis[bit] = w; break; }
                w ^= basis[bit];
            }
        if (w) res.push_back(v);
    }
    return res;
}

// xor of e[i] over the set bits i of mask (mask != 0 gives a nonzero size since e is independent)
u64 combine(const vector<u64> &e, u64 mask) {
    u64 v = 0;
    for (int i = 0; i < (int)e.size(); ++i)
        if (mask >> i & 1) v ^= e[i];
    return v;
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 2}, {{1, 2}, {1, 2, 3}}); break;
        case 2: print({5}, {{1, 2, 3}, {4, 5, 6, 7}}); break;
        case 3: print({}, {{42}}); break;
        case 4: print({3, 3}, {{1, 4}, {8}}); break;
        case 5: {
            vector<u64> alice;
            for (int i = 0; i < 60; ++i) alice.push_back(1ULL << i);
            print(alice, {{12345, 1}});
            break;
        }
        case 6: {
            vector<vector<u64>> boxes;
            for (int i = 0; i < 60; ++i) boxes.push_back({1ULL << i});
            print({}, boxes);
            break;
        }
        case 7: print({}, {{1, 2}, {1}}); break;
        case 8: print({4}, {{3, 3, 3}, {3, 1, 5}, {1, 2}}); break;
        case 9: print({FULL}, {{FULL, FULL - 1}, {1, FULL}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int kind = (int)(seed % 3);
    if (mode == "max") {
        vector<u64> e = independent(60);
        if (kind == 0) {
            vector<vector<u64>> boxes(60);
            for (int i = 0; i < 5000; ++i) boxes[i % 60].push_back(combine(e, (u64)rnd(1, (long long)FULL)));
            print({}, boxes);
            return 0;
        }
        vector<u64> alice(e.begin(), e.begin() + 20);
        int m = 40;
        vector<vector<u64>> boxes(m);
        for (int j = 0; j < m; ++j) {
            int top = 20 + j;  // box j uses e_0..e_top
            u64 span = (top + 1 == 64) ? ~0ULL : ((1ULL << (top + 1)) - 1);
            if (kind == 2) span &= ~(1ULL << 59);
            for (int i = 0; i < 125; ++i) {
                u64 mask;
                if (i == 0 && kind == 1) mask = (1ULL << top) | ((u64)rng() & ((1ULL << top) - 1));
                else
                    do mask = (u64)rng() & span & (i % 3 ? ~(1ULL << top) : ~0ULL);  // two thirds miss e_top
                    while (!mask);
                boxes[j].push_back(combine(e, mask));
            }
            shuffle(boxes[j].begin(), boxes[j].end(), rng);
        }
        print(alice, boxes);
        return 0;
    }
    vector<u64> e = independent(5);
    auto size = [&]() -> u64 {
        if (kind == 0) return (u64)rnd(1, 7);
        if (kind == 1) return (u64)rnd(1, 15);
        return combine(e, (u64)rnd(1, 31));
    };
    int n = (int)rnd(0, 3), m = (int)rnd(1, 4);
    vector<u64> alice(n);
    for (u64 &v : alice) v = size();
    vector<vector<u64>> boxes(m);
    for (auto &box : boxes) {
        box.resize(rnd(1, 3));
        for (u64 &v : box) v = size();
    }
    print(alice, boxes);
    return 0;
}
