// Test generator for the Huffman Coding Benchmark (1 <= n <= 2e5, 1 <= f_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then f_1..f_n.
//   small  n <= 10, frequencies up to 9 (often equal, so ties are common)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 all f = 1e9 (the cost is about 3.5e15), 1 random up to 1e9,
//          2 Fibonacci frequencies up to 1e9 (codewords of length about 43) then 1s, 3 one huge f and 1s
// Edge cases:
//   1. n = 1: cost 0, the empty codeword (printed "-")
//   2. n = 2: codes "0" and "1", cost f1 + f2
//   3. the classic example 45 13 12 16 9 5 (cost 224)
//   4. 1 1 2 2: ties; lengths 3 3 2 1 or 2 2 2 2, both cost 12
//   5. Fibonacci 1 1 2 3 5 8 13 21: the deepest tree for its total (a chain)
//   6. eight equal frequencies: every codeword has length 3
//   7. ten frequencies 1e9: the cost 3.4e10 is beyond 2^31
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &f) {
    cout << f.size() << '\n';
    for (size_t i = 0; i < f.size(); i++) cout << f[i] << (i + 1 == f.size() ? '\n' : ' ');
}

bool edge(int c) {
    switch (c) {
        case 1: print({7}); return true;
        case 2: print({4, 9}); return true;
        case 3: print({45, 13, 12, 16, 9, 5}); return true;
        case 4: print({1, 1, 2, 2}); return true;
        case 5: print({13, 1, 8, 2, 21, 1, 5, 3}); return true;
        case 6: print(vector<long long>(8, 3)); return true;
        case 7: print(vector<long long>(10, 1000000000)); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> f;
    if (mode == "max") {
        const int N = 200000;
        const long long F = 1000000000;
        int shape = seed % 4;
        if (shape == 0) {
            f.assign(N, F);
        } else if (shape == 1) {
            for (int i = 0; i < N; i++) f.push_back(rnd(1, F));
        } else if (shape == 2) {
            long long a = 1, b = 1;
            while (a <= F) {
                f.push_back(a);
                long long c = a + b;
                a = b;
                b = c;
            }
            while ((int)f.size() < N) f.push_back(1);
        } else {
            f.assign(N - 1, 1);
            f.push_back(F);
        }
        shuffle(f.begin(), f.end(), rng);
    } else {
        int n = rnd(1, 10);
        long long hi = rnd(1, 3) == 1 ? 2 : 9;
        for (int i = 0; i < n; i++) f.push_back(rnd(1, hi));
    }
    print(f);
    return 0;
}
