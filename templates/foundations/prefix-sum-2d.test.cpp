// Stress test: PrefixSum2D vs a direct double loop on random grids and every rectangle.
#define main template_demo_main
#include "prefix-sum-2d.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: empty grid, 1 x 1 grid, single row, single column (row 0 and column 0 unused).
    {
        PrefixSum2D empty(vector<vector<long long>>{{0}});
        assert(empty.P.size() == 1 && empty.P[0].size() == 1);
        PrefixSum2D one(vector<vector<long long>>{{0, 0}, {0, -5}});
        assert(one.sum(1, 1, 1, 1) == -5);
        PrefixSum2D row(vector<vector<long long>>{{0, 0, 0, 0}, {0, 1, 2, 3}});
        assert(row.sum(1, 2, 1, 3) == 5);
        PrefixSum2D col(vector<vector<long long>>{{0, 0}, {0, 1}, {0, 2}, {0, 3}});
        assert(col.sum(1, 1, 2, 1) == 3);
    }
    // The worked example on the topic page.
    {
        vector<vector<long long>> g = {{0, 0, 0, 0, 0}, {0, 3, 1, 4, 1}, {0, 5, 9, 2, 6}, {0, 5, 3, 5, 8}};
        PrefixSum2D p(g);
        vector<vector<long long>> expect = {
            {0, 0, 0, 0, 0},
            {0, 3, 4, 8, 9},
            {0, 8, 18, 24, 31},
            {0, 13, 26, 37, 52},
        };
        assert(p.P == expect);
        assert(p.sum(2, 2, 3, 3) == 19);
        assert(p.sum(1, 1, 3, 4) == 52);
    }
    mt19937 rng(777);
    for (int round = 0; round < 200; ++round) {
        int n = 1 + rng() % 9, m = 1 + rng() % 9;
        long long span = (round % 2) ? 10 : 1000000000LL;
        vector<vector<long long>> g(n + 1, vector<long long>(m + 1, 0));
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= m; ++j) g[i][j] = (long long)(rng() % (2 * span + 1)) - span;
        PrefixSum2D p(g);
        for (int r1 = 1; r1 <= n; ++r1)
            for (int r2 = r1; r2 <= n; ++r2)
                for (int c1 = 1; c1 <= m; ++c1)
                    for (int c2 = c1; c2 <= m; ++c2) {
                        long long brute = 0;
                        for (int i = r1; i <= r2; ++i)
                            for (int j = c1; j <= c2; ++j) brute += g[i][j];
                        assert(p.sum(r1, c1, r2, c2) == brute);
                    }
    }
    cout << "prefix-sum-2d: ok\n";
    return 0;
}
