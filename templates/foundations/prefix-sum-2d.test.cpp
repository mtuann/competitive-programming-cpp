// Stress test: PrefixSum2D vs a direct double loop on random grids and every rectangle.
#define main template_demo_main
#include "prefix-sum-2d.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: empty grid, 1 x 1 grid, single row, single column.
    {
        PrefixSum2D empty(vector<vector<long long>>{});
        assert(empty.pref.size() == 1 && empty.pref[0].size() == 1);
        PrefixSum2D one(vector<vector<long long>>{{-5}});
        assert(one.sum(0, 0, 0, 0) == -5);
        PrefixSum2D row(vector<vector<long long>>{{1, 2, 3}});
        assert(row.sum(0, 1, 0, 2) == 5);
        PrefixSum2D col(vector<vector<long long>>{{1}, {2}, {3}});
        assert(col.sum(0, 0, 1, 0) == 3);
    }
    // The worked example on the topic page.
    {
        vector<vector<long long>> g = {{3, 1, 4, 1}, {5, 9, 2, 6}, {5, 3, 5, 8}};
        PrefixSum2D p(g);
        vector<vector<long long>> expect = {
            {0, 0, 0, 0, 0},
            {0, 3, 4, 8, 9},
            {0, 8, 18, 24, 31},
            {0, 13, 26, 37, 52},
        };
        assert(p.pref == expect);
        assert(p.sum(1, 1, 2, 2) == 19);
        assert(p.sum(0, 0, 2, 3) == 52);
    }
    mt19937 rng(777);
    for (int round = 0; round < 200; ++round) {
        int n = 1 + rng() % 9, m = 1 + rng() % 9;
        long long span = (round % 2) ? 10 : 1000000000LL;
        vector<vector<long long>> g(n, vector<long long>(m));
        for (auto &row : g)
            for (auto &x : row) x = (long long)(rng() % (2 * span + 1)) - span;
        PrefixSum2D p(g);
        for (int r1 = 0; r1 < n; ++r1)
            for (int r2 = r1; r2 < n; ++r2)
                for (int c1 = 0; c1 < m; ++c1)
                    for (int c2 = c1; c2 < m; ++c2) {
                        long long brute = 0;
                        for (int i = r1; i <= r2; ++i)
                            for (int j = c1; j <= c2; ++j) brute += g[i][j];
                        assert(p.sum(r1, c1, r2, c2) == brute);
                    }
    }
    cout << "prefix-sum-2d: ok\n";
    return 0;
}
