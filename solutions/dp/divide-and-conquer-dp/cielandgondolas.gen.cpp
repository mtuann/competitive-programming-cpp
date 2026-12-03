// Test generator for Codeforces 321E Ciel and Gondolas: 1 <= n <= 4000, 1 <= k <= min(n, 800),
// a symmetric n x n matrix u with 0 <= u_ij <= 9 and a zero diagonal.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..10, k 1..n; by seed % 3: entries 0..9, entries 0..1, or friend groups (0 inside a
//          random block of consecutive people, random 1..9 across blocks)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 4000 (about 32 MB of input); by seed % 4:
//          0: k = 800 (the most layers), entries random 0..9
//          1: k = 2, every entry 9 (the largest answer per layer, one balanced cut)
//          2: k random in 1..800, entries random 0..9
//          3: friend blocks of random sizes 1..10 (0 inside, 9 across), k = number of blocks (capped at 800):
//             about 730 blocks, so the answer is 0 and every cut must hit a block boundary
// Edge cases:
//   1-3. the three statement samples (answers 0, 7, 2)
//   4. n = 1, k = 1 (answer 0)
//   5. k = n (every gondola has one person, answer 0)
//   6. k = 1, every entry 9 (one gondola: 9 * n (n - 1) / 2 = 189 for n = 7)
//   7. all zeros (every split ties: the leftmost best split must still be monotone)
//   8. the worked example of the topic page (7 people, 3 gondolas, answer 3)
//   9. k = n - 1, every entry 9 (exactly one pair shares a gondola, answer 9)
//  10. friend blocks of sizes 1, 4, 1, 3 and k = 4 (unequal groups, answer 0)
//  11. k = 2, n = 9, every entry 9 (balanced cut 4 | 5: 9 * (6 + 10) = 144)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int k, const vector<vector<int>> &u) {
    int n = (int)u.size();
    string out = to_string(n) + " " + to_string(k) + "\n";
    out.reserve(out.size() + (size_t)n * n * 2);
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) {
            out += char('0' + u[i][j]);
            out += j + 1 < n ? ' ' : '\n';
        }
    fputs(out.c_str(), stdout);
}

// symmetric, zero diagonal; entry(i, j) gives u[i][j] for i < j
template <class F>
vector<vector<int>> matrix(int n, F entry) {
    vector<vector<int>> u(n, vector<int>(n, 0));
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) u[i][j] = u[j][i] = entry(i, j);
    return u;
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, matrix(5, [](int i, int j) { return (i < 2) != (j < 2) ? 1 : 0; })); break;
        case 2: print(3, matrix(8, [](int, int) { return 1; })); break;
        case 3: print(2, {{0, 2, 0}, {2, 0, 3}, {0, 3, 0}}); break;
        case 4: print(1, {{0}}); break;
        case 5: print(6, matrix(6, [](int, int) { return (int)rnd(0, 9); })); break;
        case 6: print(1, matrix(7, [](int, int) { return 9; })); break;
        case 7: print(3, matrix(6, [](int, int) { return 0; })); break;
        case 8:
            print(3, {{0, 0, 1, 2, 1, 1, 3},
                      {0, 0, 3, 1, 0, 0, 0},
                      {1, 3, 0, 3, 0, 2, 0},
                      {2, 1, 3, 0, 0, 1, 3},
                      {1, 0, 0, 0, 0, 3, 1},
                      {1, 0, 2, 1, 3, 0, 0},
                      {3, 0, 0, 3, 1, 0, 0}});
            break;
        case 9: print(7, matrix(8, [](int, int) { return 9; })); break;
        case 10: {
            vector<int> block = {0, 1, 1, 1, 1, 2, 3, 3, 3};
            print(4, matrix(9, [&](int i, int j) { return block[i] == block[j] ? 0 : (int)rnd(1, 9); }));
            break;
        }
        case 11: print(2, matrix(9, [](int, int) { return 9; })); break;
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
        int kind = (int)(seed % 4), n = 4000;
        if (kind == 3) {
            vector<int> block(n);
            int blocks = 1;
            for (int i = 1, left = (int)rnd(1, 10); i < n; ++i) {
                if (--left == 0) ++blocks, left = (int)rnd(1, 10);
                block[i] = blocks - 1;
            }
            print(min(blocks, 800), matrix(n, [&](int i, int j) { return block[i] == block[j] ? 0 : 9; }));
            return 0;
        }
        int k = kind == 0 ? 800 : kind == 1 ? 2 : (int)rnd(1, 800);
        print(k, matrix(n, [&](int, int) { return kind == 1 ? 9 : (int)rnd(0, 9); }));
        return 0;
    }
    int kind = (int)(seed % 3);
    int n = (int)rnd(1, 10), k = (int)rnd(1, n);
    if (kind == 2) {
        vector<int> block(n);
        for (int i = 1; i < n; ++i) block[i] = block[i - 1] + (rnd(0, 2) == 0);
        print(k, matrix(n, [&](int i, int j) { return block[i] == block[j] ? 0 : (int)rnd(1, 9); }));
    } else {
        print(k, matrix(n, [&](int, int) { return (int)rnd(0, kind == 0 ? 9 : 1); }));
    }
    return 0;
}
