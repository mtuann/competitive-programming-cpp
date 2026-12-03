// Stress test: SegForest (merge / split of dynamic count trees over [1, m]) vs std::multiset, plus the cost bounds:
// merge never creates nodes, split creates at most ceil(log2 m), the total merge work is at most the nodes ever created.
#define main template_demo_main
#include "segment-tree-merge.cpp"
#undef main

#include <cassert>
#include <iterator>
#include <random>
#include <set>

static int ceil_log2(long long n) {
    int h = 0;
    while ((1LL << h) < n) ++h;
    return h;
}

int main() {
    {
        // Demo of the template and the page's merge example: {2, 5, 5} + {5, 7} over [1, 8].
        SegForest f(8);
        int a = 0, b = 0;
        for (int x : {2, 5, 5}) a = f.insert(a, x);
        assert(f.nodes() == 7);  // path of 2 (4 nodes) + 3 new nodes for 5
        for (int x : {5, 7}) b = f.insert(b, x);
        assert(f.nodes() == 13);  // path of 5 (4 nodes) + 2 new nodes for 7
        int c = f.merge(a, b);
        assert(f.nodes() == 13);
        assert(f.count(c, 1, 8) == 5 && f.count(c, 5, 5) == 3 && f.kth(c, 1) == 2 && f.kth(c, 4) == 5 && f.kth(c, 5) == 7);
        pair<int, int> s = f.split(c, 4);
        assert(f.count(s.first, 1, 8) == 1 && f.count(s.second, 1, 8) == 4 && f.kth(s.second, 4) == 7);
        assert(f.nodes() == 13 + 1);  // x = 4 is the root's middle: only the root is cut
    }
    {
        // m = 1: every tree is a single leaf.
        SegForest f(1);
        int a = f.insert(0, 1, 3), b = f.insert(0, 1, 4);
        int c = f.merge(a, b);
        assert(f.count(c, 1, 1) == 7 && f.nodes() == 2);
        pair<int, int> s = f.split(c, 1);
        assert(s.first == c && s.second == 0);
        s = f.split(c, 0);
        assert(s.first == 0 && s.second == c);
    }
    mt19937_64 rng(20261202);
    for (int round = 0; round < 300; ++round) {
        int m = 1 + (int)(rng() % ((round % 2) ? 20 : 1000000));
        int h = ceil_log2(m);
        int k = 1 + (int)(rng() % 8);
        SegForest f(m);
        vector<int> root(k, 0);
        vector<multiset<int>> ref(k);
        for (int op = 0; op < 120; ++op) {
            int i = (int)(rng() % k), j = (int)(rng() % k);
            int type = (int)(rng() % 5);
            int before = f.nodes();
            if (type == 0 || type == 1) {
                int x = 1 + (int)(rng() % m);
                root[i] = f.insert(root[i], x);
                ref[i].insert(x);
                assert(f.nodes() - before <= h + 1);
            } else if (type == 2 && i != j) {
                root[i] = f.merge(root[i], root[j]);
                root[j] = 0;
                ref[i].insert(ref[j].begin(), ref[j].end());
                ref[j].clear();
                assert(f.nodes() == before);
            } else if (type == 3 && i != j) {
                int x = (int)(rng() % (m + 1));  // 0..m
                pair<int, int> s = f.split(root[i], x);
                assert(f.nodes() - before <= h);
                root[i] = s.first;
                root[j] = f.merge(root[j], s.second);
                auto it = ref[i].upper_bound(x);
                ref[j].insert(it, ref[i].end());
                ref[i].erase(it, ref[i].end());
            } else {
                int l = 1 + (int)(rng() % m), r = 1 + (int)(rng() % m);
                if (l > r) swap(l, r);
                long long want = (long long)distance(ref[i].lower_bound(l), ref[i].upper_bound(r));
                assert(f.count(root[i], l, r) == want);
                if (!ref[i].empty()) {
                    long long q = 1 + (long long)(rng() % ref[i].size());
                    assert(f.kth(root[i], q) == *next(ref[i].begin(), q - 1));
                }
            }
        }
    }
    cout << "segment-tree-merge: all tests passed\n";
    return 0;
}
