// Stress test: PairingHeap (meld / pop) vs sorted vectors, with duplicates and many heaps; plus the order of
// a long child list (the two-pass rule) and the worked example of the topic page.
#define main template_demo_main
#include "pairing-heap.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

int main() {
    // The demo.
    {
        PairingHeap h({0, 5, 2, 7, 1, 4});
        int root = 0;
        for (int i = 1; i <= 5; ++i) root = h.meld(root, i);
        vector<long long> got;
        while (root) got.push_back(h.key[root]), root = h.pop(root);
        assert((got == vector<long long>{1, 2, 4, 5, 7}));
    }
    // Topic page, pairing-heap example: root 1 with children 9 2 8 4 7 6 (inserted as 6 7 4 8 2 9).
    {
        PairingHeap h({0, 1, 9, 2, 8, 4, 7, 6});
        int ids[] = {7, 6, 5, 4, 3, 2};
        int root = 1;
        for (int id : ids) root = h.meld(root, id);
        assert(root == 1 && h.child[1] == 2);
        root = h.pop(root);  // pairs (9,2) (8,4) (7,6) -> 2, 4, 6; right to left: meld(4, 6) = 4, meld(2, 4) = 2
        assert(root == 3 && h.key[root] == 2);
        assert(h.child[3] == 5 && h.key[h.child[3]] == 4 && h.key[h.sib[h.child[3]]] == 9);
    }
    // Equal keys: smaller id first.
    {
        PairingHeap h({0, 3, 3, 3, 3});
        int root = 0;
        for (int i : {4, 2, 3, 1}) root = h.meld(root, i);
        for (int want = 1; want <= 4; ++want) assert(root == want), root = h.pop(root);
        assert(root == 0);
    }
    mt19937 rng(20261203);
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + rng() % 60;
        long long span = (round % 2) ? 3 : 1000000000LL;
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        PairingHeap h(a);
        int k = 1 + rng() % 4;
        vector<int> root(k, 0);
        vector<vector<int>> ref(k);
        auto better = [&](int x, int y) { return a[x] != a[y] ? a[x] < a[y] : x < y; };
        int next = 1;
        for (int op = 0; op < 200; ++op) {
            int t = rng() % 3, j = rng() % k;
            if (t == 0 && next <= n) {
                root[j] = h.meld(root[j], next), ref[j].push_back(next), ++next;
            } else if (t == 1 && k > 1) {
                int i = rng() % k;
                if (i == j) continue;
                root[j] = h.meld(root[j], root[i]), root[i] = 0;
                ref[j].insert(ref[j].end(), ref[i].begin(), ref[i].end()), ref[i].clear();
            } else if (!ref[j].empty()) {
                auto it = min_element(ref[j].begin(), ref[j].end(), better);
                assert(root[j] == *it);
                ref[j].erase(it);
                root[j] = h.pop(root[j]);
            }
        }
    }
    // Ascending keys melded one by one: one root with n - 1 children; the first pop must stay fast.
    {
        const int N = 300000;
        vector<long long> a(N + 1);
        for (int i = 1; i <= N; ++i) a[i] = i;
        PairingHeap h(a);
        int root = 0;
        for (int i = 1; i <= N; ++i) root = h.meld(root, i);
        for (int want = 1; want <= N; ++want) assert(root == want), root = h.pop(root);
    }
    cout << "pairing heap: all tests passed\n";
    return 0;
}
