// Stress test: DSU (union by size + path compression) vs a brute-force labelling on random operations.
// Also checks the depth bound of the topic page: every tree has depth <= log2(n), and a merge returns
// false exactly when both elements were already in the same set.
#define main template_demo_main
#include "dsu-basic.cpp"
#undef main

#include <cassert>
#include <random>

int depth_of(const DSU &d, int x) {
    int depth = 0;
    while (d.parent[x] != x) x = d.parent[x], ++depth;
    return depth;
}

int main() {
    mt19937 rng(12345);
    for (int round = 0; round < 300; ++round) {
        int n = 1 + rng() % 40;
        DSU dsu(n);
        vector<int> label(n);
        for (int i = 0; i < n; ++i) label[i] = i;
        for (int op = 0; op < 120; ++op) {
            int a = rng() % n, b = rng() % n;
            if (rng() % 2) {
                bool merged = dsu.unite(a, b);
                assert(merged == (label[a] != label[b]));
                int from = label[b], to = label[a];
                for (int &l : label)
                    if (l == from) l = to;
            } else {
                assert(dsu.same(a, b) == (label[a] == label[b]));
                int count = 0;
                for (int l : label) count += l == label[a];
                assert(dsu.component_size(a) == count);
            }
            int log2n = 0;
            while ((2 << log2n) <= n) ++log2n;  // floor(log2 n)
            for (int x = 0; x < n; ++x) assert(depth_of(dsu, x) <= log2n);
        }
    }
    // a long chain of merges stays shallow: unite(i, i + 1) for every i
    DSU chain(1 << 16);
    for (int i = 0; i + 1 < (1 << 16); ++i) chain.unite(i, i + 1);
    for (int x = 0; x < (1 << 16); ++x) assert(depth_of(chain, x) <= 16);
    assert(chain.component_size(12345) == (1 << 16));
    cout << "dsu: ok\n";
    return 0;
}
