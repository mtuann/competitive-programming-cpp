// Generator for Matrix Game: ./gen <seed> [small|edge|max]
//   small: m, n in 1..4, entries in [-3, 3] (many ties, degenerate pivots) or, for one seed in four, [-1000, 1000].
//   edge k (k = 1..14), all with m + n <= 14 so the brute force can run:
//     1  the page's 2 x 3 example (value 1/7, the first column is never played)
//     2  3 x 3 rock-paper-scissors with unequal payoffs (value 20/81)
//     3  1 x 1
//     4  1 x 6: the row player has no choice, value = the row minimum
//     5  6 x 1: value = the column maximum
//     6  4 x 4 all entries equal to -7
//     7  3 x 3 all zeros (every strategy is optimal)
//     8  4 x 4 with a saddle point (pure optimal strategies)
//     9  classic rock-paper-scissors (value 0, unique uniform strategies)
//    10  7 x 7 identity (value 1/7)
//    11  matching pennies at the limits +-1000
//    12  3 x 5 all entries -1000
//    13  4 x 4 with duplicated rows and columns (degenerate tableau)
//    14  4 x 3 with a strictly dominated row and a strictly dominated column
//   max: m = n = 100, shape by seed % 4: random in [-1000, 1000]; skew-symmetric (value 0); entries in
//     {-1, 0, 1} (highly degenerate); 1000 on the diagonal and -1000 elsewhere.
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <vector>
using namespace std;

void print(const vector<vector<long long>>& a) {
    printf("%d %d\n", (int)a.size(), (int)a[0].size());
    for (auto& r : a)
        for (size_t j = 0; j < r.size(); ++j) printf("%lld%c", r[j], j + 1 == r.size() ? '\n' : ' ');
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], 0, 10) : 1;
    const char* mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    using M = vector<vector<long long>>;
    if (!strcmp(mode, "edge")) {
        M a;
        switch (seed) {
            case 1: a = {{2, -1, 3}, {-1, 1, -2}}; break;
            case 2: a = {{0, -2, 3}, {3, 0, -4}, {-2, 4, 0}}; break;
            case 3: a = {{-5}}; break;
            case 4: a = {{4, -3, 8, 0, -3, 1000}}; break;
            case 5: a = {{4}, {-3}, {8}, {0}, {-3}, {-1000}}; break;
            case 6: a = M(4, vector<long long>(4, -7)); break;
            case 7: a = M(3, vector<long long>(3, 0)); break;
            case 8: a = {{5, 1, 7, 2}, {6, 4, 9, 5}, {0, 3, 8, 1}, {2, 2, 6, 3}}; break;
            case 9: a = {{0, -1, 1}, {1, 0, -1}, {-1, 1, 0}}; break;
            case 10: a = M(7, vector<long long>(7, 0)); for (int i = 0; i < 7; ++i) a[i][i] = 1; break;
            case 11: a = {{1000, -1000}, {-1000, 1000}}; break;
            case 12: a = M(3, vector<long long>(5, -1000)); break;
            case 13: a = {{3, 3, -1, -1}, {3, 3, -1, -1}, {-2, -2, 4, 4}, {-2, -2, 4, 4}}; break;
            case 14: a = {{3, -1, 5}, {-2, 2, 4}, {-3, -2, 0}, {1, 1, 6}}; break;
            default: return 3;
        }
        print(a);
        return 0;
    }
    if (!strcmp(mode, "max")) {
        int n = 100;
        M a(n, vector<long long>(n));
        int shape = (int)(seed % 4);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) {
                if (shape == 0) a[i][j] = rnd(-1000, 1000);
                else if (shape == 1) { if (j > i) a[i][j] = rnd(-1000, 1000); else if (j == i) a[i][j] = 0; else a[i][j] = -a[j][i]; }
                else if (shape == 2) a[i][j] = rnd(-1, 1);
                else a[i][j] = i == j ? 1000 : -1000;
            }
        print(a);
        return 0;
    }
    int m = (int)rnd(1, 4), n = (int)rnd(1, 4);
    long long R = seed % 4 == 3 ? 1000 : 3;
    M a(m, vector<long long>(n));
    for (auto& r : a) for (auto& v : r) v = rnd(-R, R);
    print(a);
    return 0;
}
