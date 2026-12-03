// Stress test: Fenwick2D vs a plain grid on random point adds and rectangle sums, plus build().
#define main template_demo_main
#include "fenwick-2d.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2024);
    // edge shapes: 1 x 1, 1 x m, n x 1, powers of two and just above
    vector<pair<int, int>> shapes = {{1, 1}, {1, 7}, {7, 1}, {8, 8}, {9, 5}, {16, 17}};
    for (int round = 0; round < 400; ++round) {
        int n, m;
        if (round < (int)shapes.size()) tie(n, m) = shapes[round];
        else n = 1 + rng() % 12, m = 1 + rng() % 12;
        vector<vector<long long>> a(n + 1, vector<long long>(m + 1, 0));
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= m; ++j) a[i][j] = (long long)(rng() % 2001) - 1000;
        Fenwick2D fw(n, m);
        if (round % 2) fw.build(a);
        else
            for (int i = 1; i <= n; ++i)
                for (int j = 1; j <= m; ++j) fw.add(i, j, a[i][j]);
        for (int op = 0; op < 150; ++op) {
            if (rng() % 2) {
                int r = 1 + rng() % n, c = 1 + rng() % m;
                long long d = (long long)(rng() % 2001) - 1000;
                fw.add(r, c, d);
                a[r][c] += d;
            } else {
                int x1 = 1 + rng() % n, x2 = 1 + rng() % n, y1 = 1 + rng() % m, y2 = 1 + rng() % m;
                if (x1 > x2) swap(x1, x2);
                if (y1 > y2) swap(y1, y2);
                long long brute = 0;
                for (int i = x1; i <= x2; ++i)
                    for (int j = y1; j <= y2; ++j) brute += a[i][j];
                assert(fw.sum(x1, y1, x2, y2) == brute);
            }
        }
        // prefix sums with a 0 index are empty
        assert(fw.sum(0, m) == 0 && fw.sum(n, 0) == 0);
    }
    // large values: 1000 x 1000 cells of 1e9 do not overflow long long
    Fenwick2D big(1000, 1000);
    big.add(1, 1, 1000000000LL * 1000000);
    assert(big.sum(1, 1, 1000, 1000) == 1000000000000000LL);
    cout << "fenwick-2d: ok\n";
    return 0;
}
