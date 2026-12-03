// Stress test: PersistentCountTree (persistent-segment-tree-kth.cpp) against sorting a[l..r]: k-th smallest and
// count_le on every range of random arrays (few distinct values, all distinct, all equal, m = 1), plus n = 2 * 10^5.
#define main template_demo_main
#include "persistent-segment-tree-kth.cpp"
#undef main

#include <cassert>
#include <random>

mt19937 rng(20261203);

int main() {
    for (int round = 0; round < 1500; ++round) {
        int n = 1 + (int)(rng() % 25);
        int span = round % 4 == 0 ? 1 : round % 4 == 1 ? 3 : 1000000000;
        vector<int> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (int)(rng() % span) - span / 2;
        vector<int> vals(a.begin() + 1, a.end());
        sort(vals.begin(), vals.end());
        vals.erase(unique(vals.begin(), vals.end()), vals.end());
        int m = (int)vals.size();
        PersistentCountTree t(m, n);
        vector<int> root(n + 1, 0), rk(n + 1);
        for (int i = 1; i <= n; ++i) {
            rk[i] = int(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin()) + 1;
            root[i] = t.insert(root[i - 1], rk[i]);
        }
        for (int l = 1; l <= n; ++l)
            for (int r = l; r <= n; ++r) {
                vector<int> s(rk.begin() + l, rk.begin() + r + 1);
                sort(s.begin(), s.end());
                for (int k = 1; k <= r - l + 1; ++k) assert(t.kth(root[l - 1], root[r], k) == s[k - 1]);
                for (int x = 0; x <= m; ++x)
                    assert(t.count_le(root[l - 1], root[r], x) == int(upper_bound(s.begin(), s.end(), x) - s.begin()));
            }
    }
    {
        int n = 200000;
        vector<int> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (int)(rng() % 1000000000);
        vector<int> vals(a.begin() + 1, a.end());
        sort(vals.begin(), vals.end());
        vals.erase(unique(vals.begin(), vals.end()), vals.end());
        int m = (int)vals.size();
        PersistentCountTree t(m, n);
        vector<int> root(n + 1, 0);
        for (int i = 1; i <= n; ++i)
            root[i] = t.insert(root[i - 1], int(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin()) + 1);
        assert(t.kth(root[0], root[n], 1) == 1 && t.kth(root[0], root[n], n) == m);
        for (int q = 0; q < 50; ++q) {
            int l = 1 + (int)(rng() % n), r = min(n, l + (int)(rng() % 300));
            vector<int> s(a.begin() + l, a.begin() + r + 1);
            sort(s.begin(), s.end());
            int k = 1 + (int)(rng() % (r - l + 1));
            assert(vals[t.kth(root[l - 1], root[r], k) - 1] == s[k - 1]);
        }
    }
    cout << "ok\n";
    return 0;
}
