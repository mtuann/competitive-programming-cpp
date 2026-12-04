// Test generator for Library Checker Cartesian Tree (1 <= N <= 1e6, 0 <= a_i <= 1e9, all a_i distinct).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then a_0 .. a_{N-1}.
//   small  N <= 12, distinct values from 0..30 (or 0..1e9)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e6; shape by seed % 4: 0 random distinct values, 1 increasing (a path of right children,
//          depth N - 1, the stack grows to N), 2 decreasing (a path of left children: every element pops
//          exactly one), 3 almost increasing (increasing with 100 random swaps: long pop chains)
// Edge cases:
//   1. N = 1 (the root is its own parent: prints 0)
//   2. N = 2 increasing: 0 -> root, 1 is its right child
//   3. N = 2 decreasing: 1 -> root, 0 is its left child
//   4. the sample 1 0 2
//   5. the sample of 11 values (9 3 7 1 8 12 10 20 15 18 5)
//   6. increasing 0..9 (a right spine)
//   7. decreasing 9..0 (a left spine)
//   8. a valley: large values, the minimum in the middle, then large values (a "V")
//   9. a mountain: increasing, then decreasing (the right spine is popped step by step)
//  10. values 0 and 1e9 at the ends
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

// n distinct values in [0, hi], in random order
vector<long long> distinct(int n, long long hi) {
    vector<long long> v;
    if (hi < 4LL * n) {
        for (long long x = 0; x <= hi; ++x) v.push_back(x);
        shuffle(v.begin(), v.end(), rng);
        v.resize(n);
        return v;
    }
    // spread: one value per bucket of width hi / n, then shuffle
    long long w = hi / n;
    for (int i = 0; i < n; ++i) v.push_back(i * w + rnd(0, w - 1));
    shuffle(v.begin(), v.end(), rng);
    return v;
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({5}); return true;
        case 2: print({3, 8}); return true;
        case 3: print({8, 3}); return true;
        case 4: print({1, 0, 2}); return true;
        case 5: print({9, 3, 7, 1, 8, 12, 10, 20, 15, 18, 5}); return true;
        case 6: { vector<long long> a; for (int i = 0; i < 10; ++i) a.push_back(i); print(a); return true; }
        case 7: { vector<long long> a; for (int i = 9; i >= 0; --i) a.push_back(i); print(a); return true; }
        case 8: print({90, 70, 50, 30, 10, 0, 20, 40, 60, 80}); return true;
        case 9: print({0, 20, 40, 60, 90, 80, 50, 30, 10}); return true;
        case 10: print({B, 7, 3, 0}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    if (mode == "max") {
        const int N = 1000000;
        int shape = seed % 4;
        if (shape == 0) a = distinct(N, 1000000000);
        else {
            for (int i = 0; i < N; ++i) a.push_back(shape == 2 ? 1000000000LL - i : (long long)i * 1000);
            if (shape == 3)
                for (int k = 0; k < 100; ++k) swap(a[rnd(0, N - 1)], a[rnd(0, N - 1)]);
        }
    } else {
        int n = rnd(1, 12);
        a = distinct(n, rnd(0, 1) ? 30 : 1000000000);
    }
    print(a);
    return 0;
}
