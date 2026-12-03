// Test generator for VN SPOJ VMMARBLE: N boxes, M colors, at most K marbles per move; A[i][j] is
// the number of color-j marbles in box i, 0 <= A[i][j] <= 10^5, M <= N. Subtasks: N <= 1000,
// M <= 10, K = 1; N <= 50, M <= 3, K = 2.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  by seed % 3: K = 1, N 1..4, M 1..min(N, 3), at most 7 marbles; or K = 2 with the
//          same shape; or K = 2, N 3..5, M = 3, A[i][j] 0..3, at most 11 marbles (many odd
//          groups, so relays and shared moves show up). All BFS-sized.
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 2: K = 1, N = 1000, M = 10, A up to 10^5 (the 2^10 mask DP), or
//          K = 2, N = 50, M = 3, A a mix of 0..5 and up to 10^5 (the (d0, d1, d2) DP)
// Edge cases 1-5 use K = 1, 6-9 use K = 2:
//   1. the statement sample (8)
//   2. already sorted, including empty boxes (0)
//   3. one box with two colors and nothing else to use: N = 2 (move the smaller color out)
//   4. a color whose best keeper is a box where it is not the majority (coverage forces it)
//   5. all zeros (0)
//   6. two odd marbles travel together and pair up in the next box (2, not 3)
//   7. a relay: box 2 receives a marble and sends a mixed pair on (3, not 4)
//   8. a relay through the keeper of the first box's own color (3, not 4)
//   9. three boxes, each with one marble of each other color (triangle)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, int m, int k, const vector<vector<long long>> &a) {
    string out = to_string(n) + " " + to_string(m) + " " + to_string(k) + "\n";
    for (auto &row : a)
        for (int j = 0; j < m; ++j) out += to_string(row[j]) + (j + 1 == m ? "\n" : " ");
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print(3, 2, 1, {{5, 3}, {4, 6}, {1, 9}}); break;
        case 2: print(4, 2, 1, {{3, 0}, {0, 0}, {0, 7}, {2, 0}}); break;
        case 3: print(2, 2, 1, {{4, 3}, {0, 0}}); break;
        case 4: print(3, 3, 1, {{9, 8, 0}, {9, 0, 1}, {0, 0, 5}}); break;
        case 5: print(3, 3, 1, {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}}); break;
        case 6: print(3, 3, 2, {{1, 1, 1}, {0, 1, 1}, {0, 0, 1}}); break;
        case 7: print(3, 3, 2, {{1, 1, 2}, {1, 0, 1}, {0, 2, 1}}); break;
        case 8: print(4, 3, 2, {{0, 3, 1}, {1, 1, 0}, {3, 0, 1}, {1, 0, 0}}); break;
        case 9: print(3, 3, 2, {{2, 1, 1}, {1, 2, 1}, {1, 1, 2}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        bool k1 = seed % 2;
        int n = k1 ? 1000 : 50, m = k1 ? 10 : 3;
        vector<vector<long long>> a(n, vector<long long>(m));
        for (auto &row : a)
            for (auto &x : row) x = k1 || rng() % 2 ? rnd(0, 100000) : rnd(0, 5);
        print(n, m, k1 ? 1 : 2, a);
        return 0;
    }
    if (seed % 3 == 2) {  // dense K = 2: three colors, many odd groups
        int n = (int)rnd(3, 5), budget = 11;
        vector<vector<long long>> a(n, vector<long long>(3, 0));
        for (auto &row : a)
            for (auto &x : row) {
                x = min<long long>(budget, rnd(0, 3));
                budget -= (int)x;
            }
        print(n, 3, 2, a);
        return 0;
    }
    int n = (int)rnd(1, 4), m = (int)rnd(1, min(n, 3));
    vector<vector<long long>> a(n, vector<long long>(m, 0));
    int budget = 7;
    for (auto &row : a)
        for (auto &x : row) {
            x = min<long long>(budget, rnd(0, 2));
            budget -= (int)x;
        }
    print(n, m, seed % 3 == 0 ? 1 : 2, a);
}
