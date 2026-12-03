// Test generator for CSES Task Assignment (1 <= n <= 200, 1 <= c_ij <= 1000; n x n cost matrix).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n rows of n costs.
//   small  1 <= n <= 8; costs 1..1000, or 1..4 when seed % 3 == 0 (many ties: several optimal assignments)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 200; shape by seed % 4: 0 random 1..1000, 1 every cost 1000, 2 random 1..3 (huge ties),
//          3 c_ij = 1 + (i * j) % 1000 (structured; rows and columns look alike)
// Edge cases:
//   1. n = 1, cost 1000 (answer 1000)
//   2. the sample (answer 33)
//   3. n = 5, every cost equal (answer 5 * 7 = 35; any permutation is optimal)
//   4. n = 6, diagonal 1 and 1000 elsewhere (answer 6; the identity)
//   5. n = 5, anti-diagonal 1 and 1000 elsewhere (answer 5)
//   6. row-minimum greedy trap: [[1, 2], [1, 1000]] (greedy 1001, answer 3)
//   7. n = 5, every row's minimum is in column 1 (1), other costs 500 + row + column (0-based; answer 2017: the last row takes column 1)
//   8. n = 6 checkerboard 1 / 1000 (answer 6)
//   9. n = 3, costs 1..9 row by row (every permutation costs 15)
//  10. n = 4, maximum costs except one 999 in each row, all in distinct columns (answer 4 * 999)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<vector<int>> &c) {
    cout << c.size() << '\n';
    for (const auto &row : c) {
        for (size_t j = 0; j < row.size(); ++j) cout << row[j] << (j + 1 < row.size() ? ' ' : '\n');
    }
}

vector<vector<int>> filled(int n, int x) { return vector<vector<int>>(n, vector<int>(n, x)); }

bool edge(int k) {
    vector<vector<int>> c;
    switch (k) {
        case 1: c = {{1000}}; break;
        case 2: c = {{17, 8, 16, 9}, {7, 15, 12, 19}, {6, 9, 10, 11}, {14, 7, 13, 10}}; break;
        case 3: c = filled(5, 7); break;
        case 4: c = filled(6, 1000); for (int i = 0; i < 6; ++i) c[i][i] = 1; break;
        case 5: c = filled(5, 1000); for (int i = 0; i < 5; ++i) c[i][4 - i] = 1; break;
        case 6: c = {{1, 2}, {1, 1000}}; break;
        case 7:
            c = filled(5, 0);
            for (int i = 0; i < 5; ++i)
                for (int j = 0; j < 5; ++j) c[i][j] = j == 0 ? 1 : 500 + i + j;
            break;
        case 8:
            c = filled(6, 0);
            for (int i = 0; i < 6; ++i)
                for (int j = 0; j < 6; ++j) c[i][j] = (i + j) % 2 ? 1000 : 1;
            break;
        case 9: c = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}; break;
        case 10: c = filled(4, 1000); c[0][2] = c[1][0] = c[2][3] = c[3][1] = 999; break;
        default: return false;
    }
    print(c);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200, shape = seed % 4;
        vector<vector<int>> c = filled(n, 1000);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) {
                if (shape == 0) c[i][j] = rnd(1, 1000);
                if (shape == 2) c[i][j] = rnd(1, 3);
                if (shape == 3) c[i][j] = 1 + ((i + 1) * (j + 1)) % 1000;
            }
        print(c);
        return 0;
    }
    int n = rnd(1, 8);
    int hi = seed % 3 == 0 ? 4 : 1000;
    vector<vector<int>> c = filled(n, 0);
    for (auto &row : c)
        for (int &x : row) x = rnd(1, hi);
    print(c);
    return 0;
}
