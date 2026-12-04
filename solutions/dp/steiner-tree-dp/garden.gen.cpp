// Test generator for Codeforces 152E Garden: 1 <= n, m <= 100, n * m <= 200, 1 <= k <= min(n * m, 7) distinct
// important squares, 1 <= a_ij <= 1000.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n * m <= 16 with at most 16 free squares, k <= 5, a in 1..9 (ties) or 1..1000
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (at most 16 free squares)
//   max    n * m = 200, k = 7; shape by seed % 4: 0 a 10 x 20 grid, random a; 1 a 1 x 200 strip, important squares
//          spread along it; 2 a 200 x 1 strip, all a = 1000; 3 a 14 x 14 grid with a maze of 1000-walls and 1-paths
// Edge cases:
//   1. the first official sample (9)
//   2. the second official sample (26)
//   3. 1 x 1, k = 1: a_11
//   4. k = 1 in a 4 x 4 grid: the flowers of that square only
//   5. 1 x 12 with important squares at both ends: the whole strip
//   6. 3 x 3 with k = 7
//   7. every a = 1000 (the largest value) in a 4 x 4 grid, the four corners important: 10000 (ten squares)
//   8. two adjacent important squares: their sum
//   9. a cheap detour around an expensive center (3 x 3, center 1000, ring 1)
//  10. a plus: important squares at the arm ends of a 5 x 5 grid, cheap arms, expensive elsewhere
//  11. a column of 4 x 1 with the 4 squares important (k = n * m = 4)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<vector<int>>& g, const vector<pair<int, int>>& imp) {
    printf("%d %d %d\n", (int)g.size(), (int)g[0].size(), (int)imp.size());
    for (auto& row : g)
        for (size_t c = 0; c < row.size(); ++c) printf("%d%c", row[c], c + 1 == row.size() ? '\n' : ' ');
    for (auto [x, y] : imp) printf("%d %d\n", x, y);
}
vector<vector<int>> grid(int n, int m, int lo, int hi) {
    vector<vector<int>> g(n, vector<int>(m));
    for (auto& row : g)
        for (int& x : row) x = rnd(lo, hi);
    return g;
}
vector<pair<int, int>> pick(int n, int m, int k) {  // k distinct squares, 1-based
    vector<int> p(n * m);
    iota(p.begin(), p.end(), 0);
    shuffle(p.begin(), p.end(), rng);
    vector<pair<int, int>> r;
    for (int i = 0; i < k; ++i) r.push_back({p[i] / m + 1, p[i] % m + 1});
    return r;
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<vector<int>> g;
        switch (seed) {
            case 1: print({{1, 2, 3}, {1, 2, 3}, {1, 2, 3}}, {{1, 2}, {3, 3}}); break;
            case 2: print({{1, 4, 5, 1, 2}, {2, 2, 2, 2, 7}, {2, 4, 1, 4, 5}, {3, 2, 1, 7, 1}}, {{1, 1}, {1, 5}, {4, 1}, {4, 4}}); break;
            case 3: print({{rnd(1, 1000)}}, {{1, 1}}); break;
            case 4: print(grid(4, 4, 1, 1000), {{2, 3}}); break;
            case 5: print(grid(1, 12, 1, 1000), {{1, 1}, {1, 12}}); break;
            case 6: print(grid(3, 3, 1, 20), pick(3, 3, 7)); break;
            case 7: print(vector<vector<int>>(4, vector<int>(4, 1000)), {{1, 1}, {1, 4}, {4, 1}, {4, 4}}); break;
            case 8: print(grid(3, 4, 1, 1000), {{2, 2}, {2, 3}}); break;
            case 9: print({{1, 1, 1}, {5, 1000, 5}, {1, 1, 1}}, {{2, 1}, {2, 3}}); break;
            case 10:
                g = vector<vector<int>>(5, vector<int>(5, 900));
                for (int i = 0; i < 5; ++i) g[2][i] = g[i][2] = 1;
                print(g, {{1, 3}, {5, 3}, {3, 1}, {3, 5}});
                break;
            case 11: print(grid(4, 1, 1, 1000), {{1, 1}, {2, 1}, {3, 1}, {4, 1}}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int shape = (int)(seed % 4);
        if (shape == 0) print(grid(10, 20, 1, 1000), pick(10, 20, 7));
        else if (shape == 1) {
            vector<pair<int, int>> imp;
            for (int i = 0; i < 7; ++i) imp.push_back({1, 1 + i * 33});
            print(grid(1, 200, 1, 1000), imp);
        } else if (shape == 2) print(vector<vector<int>>(200, vector<int>(1, 1000)), pick(200, 1, 7));
        else {
            auto g = grid(14, 14, 1, 1);
            for (int r = 1; r < 14; r += 2)
                for (int c = 0; c < 14; ++c) g[r][c] = (c == (r % 4 == 1 ? 13 : 0)) ? 1 : 1000;
            print(g, {{1, 1}, {1, 14}, {13, 1}, {13, 14}, {7, 7}, {3, 8}, {11, 4}});
        }
        return 0;
    }
    int n = rnd(1, 4), m = rnd(1, 4), k = rnd(1, min(5, n * m));
    print(grid(n, m, 1, seed % 2 ? 9 : 1000), pick(n, m, k));
    return 0;
}
