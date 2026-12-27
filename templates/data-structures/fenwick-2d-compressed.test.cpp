// Stress test: Fenwick2DCompressed vs a list of points on random reserves, adds and rectangle sums.
#define main template_demo_main
#include "fenwick-2d-compressed.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>

int main() {
    mt19937_64 rng(77);
    for (int round = 0; round < 500; ++round) {
        int n = 1 + rng() % 17;
        long long range = round % 2 ? 6 : 1000000000;  // many equal columns, or sparse ones
        auto column = [&] { return (long long)(rng() % (2 * range + 1)) - range; };
        vector<pair<int, long long>> pts(1 + rng() % 20);
        Fenwick2DCompressed f(n);
        for (auto &[r, c] : pts) {
            r = 1 + rng() % n, c = column();
            f.reserve(r, c);
        }
        f.build();
        map<pair<int, long long>, long long> a;
        for (int op = 0; op < 150; ++op) {
            if (rng() % 2) {
                auto [r, c] = pts[rng() % pts.size()];
                long long d = (long long)(rng() % 2001) - 1000;
                f.add(r, c, d);
                a[{r, c}] += d;
            } else {
                int r1 = 1 + rng() % n, r2 = 1 + rng() % n;
                // half of the column bounds are exactly on a point
                long long c1 = rng() % 2 ? pts[rng() % pts.size()].second : column();
                long long c2 = rng() % 2 ? pts[rng() % pts.size()].second : column();
                if (r1 > r2) swap(r1, r2);
                if (c1 > c2) swap(c1, c2);
                long long brute = 0;
                for (auto [p, v] : a)
                    if (r1 <= p.first && p.first <= r2 && c1 <= p.second && p.second <= c2) brute += v;
                assert(f.sum(r1, c1, r2, c2) == brute);
            }
        }
    }
    cout << "fenwick-2d-compressed: ok\n";
    return 0;
}
