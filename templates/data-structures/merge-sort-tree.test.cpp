// Stress test: MergeSortTree::count_le vs a scan.
#define main template_demo_main
#include "merge-sort-tree.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(99);
    for (int round = 0; round < 500; ++round) {
        int n = 1 + rng() % 17;
        int V = round % 2 ? 4 : 1000000000;
        vector<int> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (int)(rng() % (V + 1)) - V / 2;
        MergeSortTree mst(a);
        for (int it = 0; it < 60; ++it) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            int k = (int)(rng() % (V + 3)) - V / 2 - 1;
            int brute = 0;
            for (int i = l; i <= r; ++i) brute += a[i] <= k;
            assert(mst.count_le(l, r, k) == brute);
        }
    }
    cout << "merge-sort-tree: ok\n";
    return 0;
}
