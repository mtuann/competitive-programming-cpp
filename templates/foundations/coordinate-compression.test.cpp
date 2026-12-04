// Stress test: Compressor and compress() against direct definitions (rank = number of smaller distinct
// values), plus the interval-block rule (painting with r + 1 kept equals painting every cell).
#define main template_demo_main
#include "coordinate-compression.cpp"
#undef main

#include <climits>
#include <random>
#include <set>

int main() {
    // Edge cases: one value, all equal, extreme values.
    {
        vector<long long> a = {7};
        assert(compress(a) == vector<long long>{7} && a == vector<long long>{0});
        vector<long long> b = {3, 3, 3};
        assert(compress(b).size() == 1 && (b == vector<long long>{0, 0, 0}));
        vector<long long> c = {LLONG_MAX, LLONG_MIN, 0};
        vector<long long> xs = compress(c);
        assert((c == vector<long long>{2, 0, 1}) && xs[0] == LLONG_MIN && xs[2] == LLONG_MAX);
    }
    // The page example.
    {
        vector<long long> a = {100, 5, 1000000000, 5, 42};
        vector<long long> xs = compress(a);
        assert((a == vector<long long>{2, 0, 3, 0, 1}));
        assert((xs == vector<long long>{5, 42, 100, 1000000000}));
        Compressor c;
        for (long long v : {100, 5, 1000000000, 5, 42}) c.add(v);
        c.build();
        assert(c.size() == 4 && c.rank(42) == 1 && c.value(3) == 1000000000);
        assert(c.count_le(10) == 1 && c.count_le(4) == 0 && c.count_le(2000000000) == 4);
    }
    mt19937_64 rng(20261204);
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 30;
        long long span = (round % 3 == 0) ? 1000000000000000000LL : 6;  // small span = many duplicates
        vector<long long> a(n);
        for (auto &v : a) v = (long long)(rng() % (2 * span + 1)) - span;
        vector<long long> orig = a;
        vector<long long> xs = compress(a);
        set<long long> distinct(orig.begin(), orig.end());
        assert((int)xs.size() == (int)distinct.size());
        Compressor c;
        for (long long v : orig) c.add(v);
        c.build();
        for (int i = 0; i < n; ++i) {
            long long smaller = 0;
            for (long long d : distinct) smaller += d < orig[i];
            assert(a[i] == smaller && c.rank(orig[i]) == smaller);
            assert(c.value((int)a[i]) == orig[i] && xs[a[i]] == orig[i]);
            for (int j = 0; j < n; ++j) assert((orig[i] < orig[j]) == (a[i] < a[j]));
        }
        long long q = (long long)(rng() % (2 * span + 3)) - span - 1;
        long long le = 0;
        for (long long d : distinct) le += d <= q;
        assert(c.count_le(q) == le);
    }
    // Interval blocks: paint closed intervals in order (later on top) on cells 1..30; count visible ones.
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 6;
        vector<pair<long long, long long>> iv(n);
        for (auto &[l, r] : iv) {
            l = 1 + rng() % 30;
            r = 1 + rng() % 30;
            if (l > r) swap(l, r);
        }
        vector<int> cell(32, -1);
        for (int i = 0; i < n; ++i)
            for (long long x = iv[i].first; x <= iv[i].second; ++x) cell[x] = i;
        set<int> seen_cells(cell.begin(), cell.end());
        seen_cells.erase(-1);
        Compressor c;
        for (auto [l, r] : iv) {
            c.add(l);
            c.add(r + 1);
        }
        c.build();
        vector<int> block(c.size(), -1);
        long long painted_cells = 0, painted_blocks = 0;
        for (int i = 0; i < n; ++i)
            for (int k = c.rank(iv[i].first); k < c.rank(iv[i].second + 1); ++k) block[k] = i;
        set<int> seen_blocks;
        for (int k = 0; k + 1 < c.size(); ++k)
            if (block[k] >= 0) {
                seen_blocks.insert(block[k]);
                painted_blocks += c.value(k + 1) - c.value(k);
            }
        for (int x = 1; x <= 30; ++x) painted_cells += cell[x] >= 0;
        assert(seen_cells == seen_blocks && painted_cells == painted_blocks);
    }
    cout << "coordinate-compression: all tests passed\n";
    return 0;
}
