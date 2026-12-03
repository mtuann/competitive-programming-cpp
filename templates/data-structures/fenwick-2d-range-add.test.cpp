// Stress test: Fenwick2DRange vs a plain grid on random rectangle adds and rectangle sums.
#define main template_demo_main
#include "fenwick-2d-range-add.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(31);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 10, m = 1 + rng() % 10;
        Fenwick2DRange f(n, m);
        vector<vector<long long>> a(n + 1, vector<long long>(m + 1, 0));
        for (int op = 0; op < 120; ++op) {
            int r1 = 1 + rng() % n, r2 = 1 + rng() % n, c1 = 1 + rng() % m, c2 = 1 + rng() % m;
            if (r1 > r2) swap(r1, r2);
            if (c1 > c2) swap(c1, c2);
            if (rng() % 2) {
                long long x = (long long)(rng() % 2000001) - 1000000;
                f.add(r1, c1, r2, c2, x);
                for (int i = r1; i <= r2; ++i)
                    for (int j = c1; j <= c2; ++j) a[i][j] += x;
            } else {
                long long brute = 0;
                for (int i = r1; i <= r2; ++i)
                    for (int j = c1; j <= c2; ++j) brute += a[i][j];
                assert(f.sum(r1, c1, r2, c2) == brute);
            }
        }
    }
    cout << "fenwick-2d-range-add: ok\n";
    return 0;
}
