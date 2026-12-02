// Stress test: SparseTable::query vs a direct minimum over every range of random arrays.
#define main template_demo_main
#include "sparse-table-rmq.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 1 (one level), n = 2, a power of two and one less.
    {
        SparseTable one(vector<int>{0, 7});
        assert(one.st.size() == 1 && one.query(1, 1) == 7);
        SparseTable two(vector<int>{0, 4, 2});
        assert(two.query(1, 1) == 4 && two.query(2, 2) == 2 && two.query(1, 2) == 2);
    }
    // The worked example on the topic page: rows of the table and the queries in the text.
    {
        SparseTable s(vector<int>{0, 5, 2, 7, 1, 3, 6});
        assert(s.st.size() == 3);
        assert(s.lg[6] == 2 && s.lg[5] == 2 && s.lg[4] == 2 && s.lg[3] == 1);
        assert((vector<int>(s.st[1].begin() + 1, s.st[1].begin() + 6) == vector<int>{2, 2, 1, 1, 3}));
        assert((vector<int>(s.st[2].begin() + 1, s.st[2].begin() + 4) == vector<int>{1, 1, 1}));
        assert(s.query(2, 6) == 1 && s.query(1, 2) == 2 && s.query(5, 6) == 3 && s.query(1, 3) == 2);
        SparseTable demo(vector<int>{0, 5, 2, 7, 1, 3});
        assert(demo.query(2, 4) == 1);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 600; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 5 : 1000000000LL;
        vector<int> a(n + 1, 0);  // a[1..n]
        for (int i = 1; i <= n; ++i) a[i] = (int)((long long)(rng() % (2 * span + 1)) - span);
        SparseTable s(a);
        for (int l = 1; l <= n; ++l) {
            int m = a[l];
            for (int r = l; r <= n; ++r) {
                m = min(m, a[r]);
                assert(s.query(l, r) == m);
            }
        }
    }
    cout << "sparse-table-rmq: ok\n";
    return 0;
}
