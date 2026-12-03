// Test generator for CSES 1161 Stick Divisions (1 <= x <= 1e9, 1 <= n <= 2e5, sum d = x, d >= 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "x n", then d_1..d_n.
//   small  n <= 10, lengths up to 9 (often equal, so ties are common)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5, x <= 1e9; shape by seed % 4: 0 all d = 5000 (x = 1e9), 1 a random split of 1e9,
//          2 one long piece and 199999 pieces of length 1, 3 Fibonacci lengths (the deepest tree) then 1s
// Edge cases:
//   1. n = 1: no cut at all, cost 0
//   2. n = 2: one cut, cost x
//   3. sample: 8 3 / 2 3 3 (13)
//   4. four equal pieces: Huffman 8, a left-to-right chain of cuts 9
//   5. 1 1 2 2: ties, cost 12 whatever the tie rule
//   6. Fibonacci lengths 1 1 2 3 5 8 13 21: every merge takes the newest stick (a chain)
//   7. one long piece and small ones: 100 1 1 1 1 (the long piece is cut off first)
//   8. ten pieces of 1e8 (x = 1e9): the answer 3.4e9 is beyond 2^31 (an int total overflows)
//   9. twelve pieces of length 1: n is not a power of two, so the leaves sit at depths 3 and 4 (44)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &d) {
    long long x = 0;
    for (long long v : d) x += v;
    cout << x << ' ' << d.size() << '\n';
    for (size_t i = 0; i < d.size(); i++) cout << d[i] << (i + 1 == d.size() ? '\n' : ' ');
}

bool edge(int c) {
    switch (c) {
        case 1: print({7}); return true;
        case 2: print({4, 9}); return true;
        case 3: print({2, 3, 3}); return true;
        case 4: print({1, 1, 1, 1}); return true;
        case 5: print({2, 1, 2, 1}); return true;
        case 6: print({13, 1, 8, 2, 21, 1, 5, 3}); return true;
        case 7: print({1, 1, 100, 1, 1}); return true;
        case 8: print(vector<long long>(10, 100000000)); return true;
        case 9: print(vector<long long>(12, 1)); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> d;
    if (mode == "max") {
        const int N = 200000;
        const long long X = 1000000000;
        int shape = seed % 4;
        if (shape == 0) {
            d.assign(N, 5000);
        } else if (shape == 1) {
            d.assign(N, 1);  // then spread the remaining length at random
            long long left = X - N;
            for (int k = 0; k < 200 && left > 0; k++) {
                long long add = k == 199 ? left : rnd(0, left);
                d[rnd(0, N - 1)] += add;
                left -= add;
            }
        } else if (shape == 2) {
            d.assign(N - 1, 1);
            d.push_back(X - (N - 1));
        } else {
            long long a = 1, b = 1, total = 0;
            while (total + a + (N - (long long)d.size() - 1) <= X && (long long)d.size() < N - 1) {
                d.push_back(a);
                total += a;
                long long c = a + b;
                a = b;
                b = c;
            }
            while ((long long)d.size() < N) d.push_back(1);
        }
        shuffle(d.begin(), d.end(), rng);
    } else {
        int n = rnd(1, 10);
        long long hi = rnd(1, 3) == 1 ? 2 : 9;
        for (int i = 0; i < n; i++) d.push_back(rnd(1, hi));
    }
    print(d);
    return 0;
}
