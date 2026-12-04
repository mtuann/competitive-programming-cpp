// Test generator for Kattis How to Paint?: 1 <= N, M <= 1000, M >= c_1 >= ... >= c_N >= 0; the
// first step paints (1, 1) blue and (M, N) red, so valid inputs have c_1 >= 1 and c_N <= M - 1.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N M", then c_1 .. c_N.
//   small  N * M <= 16 (the brute force walks all sets of painted cells), random valid c
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 1000; by seed % 4: random non-increasing c; the staircase c_j = 1001 - j;
//          a 2-row-like split c_j = 500 (rectangles: largest hooks); c with sum exactly 100003,
//          so p itself is a multiple of the prime
// Edge cases:
//   1. N = 1, M = 2, c = 1 (two cells, both painted in the first step: 0 1)
//   2. N = 2, M = 1, c = 1 0 (two cells again, side by side)
//   3. the first sample (3 3 / 3 2 1)
//   4. the second sample (4 4 / 4 3 1 0)
//   5. one row: N = 6, M = 1, c = 1 1 1 0 0 0 (both shapes are single rows: C(4, 2) = 6)
//   6. one column: N = 1, M = 8, c = 5 (C(6, 4) = 15)
//   7. N = 8, M = 2, c = 2 2 2 2 0 0 0 0: two 2 x 4 rectangles, Catalan 14 each (14 * 14 * C(14, 7))
//   8. N = M = 4, staircase 4 3 2 1 (blue (4,3,2,1), red (3,2,1))
//   9. N = 4, M = 4, c = 3 3 3 3 (a full-width blue rectangle under a 1-row red strip)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <algorithm>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, int m, const vector<int> &c) {
    string out = to_string(n) + " " + to_string(m) + "\n";
    for (int j = 0; j < n; ++j) out += to_string(c[j]) + (j + 1 < n ? " " : "\n");
    fputs(out.c_str(), stdout);
}

bool edge(int k) {
    switch (k) {
        case 1: print(1, 2, {1}); break;
        case 2: print(2, 1, {1, 0}); break;
        case 3: print(3, 3, {3, 2, 1}); break;
        case 4: print(4, 4, {4, 3, 1, 0}); break;
        case 5: print(6, 1, {1, 1, 1, 0, 0, 0}); break;
        case 6: print(1, 8, {5}); break;
        case 7: print(8, 2, {2, 2, 2, 2, 0, 0, 0, 0}); break;
        case 8: print(4, 4, {4, 3, 2, 1}); break;
        case 9: print(4, 4, {3, 3, 3, 3}); break;
        default: return false;
    }
    return true;
}

// Random non-increasing heights with c_1 >= 1 and c_N <= m - 1 (needs n * m >= 2).
vector<int> random_heights(int n, int m) {
    vector<int> c(n);
    for (int &x : c) x = (int)rnd(0, m);
    sort(c.rbegin(), c.rend());
    if (c[0] == 0) c[0] = 1;
    if (c[n - 1] == m) c[n - 1] = m - 1;
    sort(c.rbegin(), c.rend());
    return c;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 1000, m = 1000, shape = (int)(seed % 4);
        vector<int> c(n);
        if (shape == 0) c = random_heights(n, m);
        else if (shape == 1) for (int j = 0; j < n; ++j) c[j] = 1000 - j;  // c_1 = 1000 = M, c_N = 1
        else if (shape == 2) for (int j = 0; j < n; ++j) c[j] = 500;
        else {
            long long left = 100003;  // fill columns greedily: 100 columns of 1000, then 3
            for (int j = 0; j < n; ++j) {
                c[j] = (int)min<long long>(left, 999);
                left -= c[j];
            }
        }
        print(n, m, c);
        return 0;
    }
    int n, m;
    do {
        n = (int)rnd(1, 8);
        m = (int)rnd(1, 8);
    } while (n * m < 2 || n * m > 16);
    print(n, m, random_heights(n, m));
    return 0;
}
