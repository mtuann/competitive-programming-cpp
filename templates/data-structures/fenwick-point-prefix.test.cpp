// Stress test: Fenwick vs a plain array on random point updates and range sums.
#define main template_demo_main
#include "fenwick-point-prefix.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937 rng(12345);
    for (int round = 0; round < 300; ++round) {
        int n = 1 + rng() % 40;
        Fenwick fw(n);
        vector<long long> a(n + 1, 0);
        for (int op = 0; op < 200; ++op) {
            if (rng() % 2) {
                int i = 1 + rng() % n;
                long long d = (long long)(rng() % 2001) - 1000;
                fw.add(i, d);
                a[i] += d;
            } else {
                int l = 1 + rng() % n, r = 1 + rng() % n;
                if (l > r) swap(l, r);
                long long brute = 0;
                for (int k = l; k <= r; ++k) brute += a[k];
                assert(fw.sum_range(l, r) == brute);
                assert(fw.sum_prefix(r) - fw.sum_prefix(l - 1) == brute);
            }
        }
    }
    cout << "fenwick: ok\n";
    return 0;
}
