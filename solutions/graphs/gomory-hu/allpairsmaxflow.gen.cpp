// Test generator for UVa 11594 All Pairs Maximum Flow: the number of cases, then per case n (0 <= n <= 200) and a
// symmetric n x n matrix of capacities 0..10000 with zero diagonal. Print "Case #x:" and the n x n matrix of maximum
// flows. (The statement does not say that the diagonal is 0; the kit always writes 0 there, the solution ignores it.)
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..4 cases, n 0..8, density by seed % 3 (sparse, half, full), capacities 0..3 or 0..10000
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    3 cases with n = 200: a full random matrix, a sparse one (5% of the pairs), and two halves joined by
//          two pipes of capacity 1
// Edge cases:
//   1. the sample (n = 2, 6, 0, 1)
//   2. n = 3 with no pipe (all zeros)
//   3. the topic's 6-vertex worked example (Wikipedia's)
//   4. a path 1-2-3-4 with capacities 10000, 1, 10000 (the middle pipe decides most pairs)
//   5. a complete graph on 8 nodes, every capacity 10000 (70000 for every pair)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef vector<vector<int>> M;

vector<M> cases;
M empty_matrix(int n) { return M(n, vector<int>(n, 0)); }
void set_pipe(M &a, int i, int j, int c) { a[i][j] = a[j][i] = c; }

bool edge(int k) {
    switch (k) {
        case 1: {
            M a = empty_matrix(2);
            set_pipe(a, 0, 1, 2);
            M b = empty_matrix(6);
            int es[7][2] = {{0, 1}, {0, 2}, {0, 4}, {1, 3}, {1, 5}, {2, 3}, {4, 5}};
            for (auto &e : es) set_pipe(b, e[0], e[1], 1);
            cases = {a, b, empty_matrix(0), empty_matrix(1)};
            break;
        }
        case 2: cases = {empty_matrix(3)}; break;
        case 3: {
            M a = empty_matrix(6);
            int es[9][3] = {{0, 1, 1}, {0, 2, 7}, {1, 2, 1}, {1, 3, 3}, {1, 4, 2}, {2, 4, 4}, {3, 4, 1}, {3, 5, 6}, {4, 5, 2}};
            for (auto &e : es) set_pipe(a, e[0], e[1], e[2]);
            cases = {a};
            break;
        }
        case 4: {
            M a = empty_matrix(4);
            set_pipe(a, 0, 1, 10000), set_pipe(a, 1, 2, 1), set_pipe(a, 2, 3, 10000);
            cases = {a};
            break;
        }
        case 5: {
            M a = empty_matrix(8);
            for (int i = 0; i < 8; ++i)
                for (int j = i + 1; j < 8; ++j) set_pipe(a, i, j, 10000);
            cases = {a};
            break;
        }
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        if (!edge((int)seed)) return 3;
    } else if (mode == "max") {
        for (int kind = 0; kind < 3; ++kind) {
            int n = 200;
            M a = empty_matrix(n);
            for (int i = 0; i < n; ++i)
                for (int j = i + 1; j < n; ++j) {
                    if (kind == 0) set_pipe(a, i, j, (int)rnd(0, 10000));
                    else if (kind == 1) set_pipe(a, i, j, rnd(0, 19) == 0 ? (int)rnd(1, 10000) : 0);
                    else if ((i < 100) == (j < 100)) set_pipe(a, i, j, (int)rnd(0, 10000));
                }
            if (kind == 2) set_pipe(a, (int)rnd(0, 99), (int)rnd(100, 199), 1), set_pipe(a, (int)rnd(0, 99), (int)rnd(100, 199), 1);
            cases.push_back(a);
        }
    } else {
        int cnt = (int)rnd(1, 4), kind = (int)(seed % 3);
        for (int t = 0; t < cnt; ++t) {
            int n = (int)rnd(0, 8);
            int maxc = rnd(0, 1) ? 3 : 10000;
            M a = empty_matrix(n);
            for (int i = 0; i < n; ++i)
                for (int j = i + 1; j < n; ++j) {
                    bool on = kind == 2 || (kind == 1 ? rnd(0, 1) : rnd(0, 3) == 0);
                    if (on) set_pipe(a, i, j, (int)rnd(0, maxc));
                }
            cases.push_back(a);
        }
    }
    string out = to_string(cases.size()) + "\n";
    for (auto &a : cases) {
        out += to_string(a.size()) + "\n";
        for (auto &row : a) {
            for (size_t j = 0; j < row.size(); ++j) out += to_string(row[j]) + (j + 1 == row.size() ? "\n" : " ");
        }
    }
    fputs(out.c_str(), stdout);
}
