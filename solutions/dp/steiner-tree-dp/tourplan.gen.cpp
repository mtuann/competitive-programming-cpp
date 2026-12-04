// Test generator for Luogu P4294: 1 <= N, M <= 10, values 0..2^16 (0 = attraction), at most 10 attractions.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N * M <= 16, 1..5 attractions, values 1..9 (ties) or 1..65536
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (at most 16 road cells)
//   max    N = M = 10, 10 attractions; shape by seed % 3: 0 random values 1..65536, attractions anywhere; 1 a maze:
//          walls of 65536 with corridors of value 1, attractions in the corridors; 2 every road cell 65536 (ties),
//          attractions at the four corners and on the border
// Edge cases:
//   1. the official sample (6)
//   2. 1 x 1 with an attraction: 0, plan "x"
//   3. 1 x 1 without an attraction (K = 0, not excluded by the statement): 0, plan "_"
//   4. 1 x 10 with attractions at both ends: the sum of the eight cells between
//   5. 2 x 5, every cell an attraction (K = 10): 0, all 'x'
//   6. two adjacent attractions and expensive cells around: 0
//   7. a detour of value-1 cells along the border (5) beats the straight line of three value-100 cells
//   8. 4 x 4 with 10 attractions
//   9. every road cell 65536 (the largest value), 3 attractions in a 4 x 4 grid
//  10. a plus: attractions at the four arm ends of a 5 x 5 grid, arms of value 1, center 50: 54 (the center is a
//      Steiner cell of degree 4)
//  11. three attractions joined by a T-junction at a road cell
//  12. a 3 x 3 grid with an attraction in each corner and value 1 everywhere: 3 (a "C" or an "I" through the center)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<vector<int>>& g) {
    printf("%d %d\n", (int)g.size(), (int)g[0].size());
    for (auto& row : g)
        for (size_t c = 0; c < row.size(); ++c) printf("%d%c", row[c], c + 1 == row.size() ? '\n' : ' ');
}
vector<vector<int>> grid(int n, int m, int lo, int hi) {
    vector<vector<int>> g(n, vector<int>(m));
    for (auto& row : g)
        for (int& x : row) x = rnd(lo, hi);
    return g;
}
void place(vector<vector<int>>& g, int k) {  // k attractions at distinct random cells
    int n = (int)g.size(), m = (int)g[0].size();
    vector<int> p(n * m);
    iota(p.begin(), p.end(), 0);
    shuffle(p.begin(), p.end(), rng);
    for (int i = 0; i < k; ++i) g[p[i] / m][p[i] % m] = 0;
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<vector<int>> g;
        switch (seed) {
            case 1: g = {{0, 1, 1, 0}, {2, 5, 5, 1}, {1, 5, 5, 1}, {0, 1, 1, 0}}; break;
            case 2: g = {{0}}; break;
            case 3: g = {{7}}; break;
            case 4: g = grid(1, 10, 1, 65536), g[0][0] = g[0][9] = 0; break;
            case 5: g = vector<vector<int>>(2, vector<int>(5, 0)); break;
            case 6: g = grid(3, 4, 500, 65536), g[1][1] = g[1][2] = 0; break;
            case 7: g = {{1, 1, 1, 1, 1}, {0, 100, 100, 100, 0}, {100, 100, 100, 100, 100}}; break;
            case 8: g = grid(4, 4, 1, 30), place(g, 10); break;
            case 9: g = vector<vector<int>>(4, vector<int>(4, 65536)), g[0][0] = g[3][1] = g[1][3] = 0; break;
            case 10:
                g = vector<vector<int>>(5, vector<int>(5, 1000));
                for (int i = 0; i < 5; ++i) g[2][i] = g[i][2] = 1;
                g[0][2] = g[4][2] = g[2][0] = g[2][4] = 0, g[2][2] = 50;
                break;
            case 11: g = {{0, 3, 3, 3, 0}, {9, 9, 2, 9, 9}, {9, 9, 2, 9, 9}, {9, 9, 0, 9, 9}}; break;
            case 12: g = {{0, 1, 0}, {1, 1, 1}, {0, 1, 0}}; break;
            default: return 3;
        }
        print(g);
        return 0;
    }
    if (mode == "max") {
        int shape = (int)(seed % 3);
        vector<vector<int>> g;
        if (shape == 0) g = grid(10, 10, 1, 65536), place(g, 10);
        else if (shape == 1) {
            g = vector<vector<int>>(10, vector<int>(10, 65536));
            for (int r = 0; r < 10; r += 2)
                for (int c = 0; c < 10; ++c) g[r][c] = 1;           // corridors on even rows
            for (int r = 1; r < 10; r += 2) g[r][r % 4 == 1 ? 9 : 0] = 1;  // a snake: one gap per wall row
            for (int i = 0; i < 10; ++i) g[2 * (i % 5)][i < 5 ? 1 + 2 * i : 2 * (i - 5)] = 0;
        } else {
            g = vector<vector<int>>(10, vector<int>(10, 65536));
            int cells[10][2] = {{0, 0}, {0, 9}, {9, 0}, {9, 9}, {0, 4}, {4, 0}, {9, 5}, {5, 9}, {0, 7}, {7, 0}};
            for (auto& c : cells) g[c[0]][c[1]] = 0;
        }
        print(g);
        return 0;
    }
    int n = rnd(1, 4), m = rnd(1, 4), k = rnd(1, min(5, n * m));
    auto g = grid(n, m, 1, seed % 2 ? 9 : 65536);
    place(g, k);
    print(g);
    return 0;
}
