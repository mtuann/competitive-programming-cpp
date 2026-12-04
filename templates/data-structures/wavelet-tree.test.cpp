// Stress test: WaveletTree (1-based [l, r], 1-based k) vs sorting the subarray, on random arrays with many
// duplicates, negative and extreme values; plus the worked example and a node-level check that every node's
// left[] counts are a stable partition of its parent's subsequence.
#define main template_demo_main
#include "wavelet-tree.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>

// Rebuild each node's subsequence from scratch and compare its left[] array.
static void check_nodes(const WaveletTree &wt, int v, int lo, int hi, const vector<int> &seq) {
    if (seq.empty()) return;
    const vector<int> &lf = wt.left[v];
    assert((int)lf.size() == (int)seq.size() + 1 && lf[0] == 0);
    if (lo == hi) return;
    int mid = (lo + hi) / 2;
    vector<int> ls, rs;
    for (size_t i = 0; i < seq.size(); ++i) {
        assert(lf[i + 1] - lf[i] == (seq[i] <= mid ? 1 : 0));
        (seq[i] <= mid ? ls : rs).push_back(seq[i]);
    }
    check_nodes(wt, 2 * v, lo, mid, ls);
    check_nodes(wt, 2 * v + 1, mid + 1, hi, rs);
}

int main() {
    {
        WaveletTree wt({0, 1, 5, 2, 6, 3, 7, 4});
        assert(wt.kth(2, 5, 3) == 5 && wt.kth(4, 4, 1) == 6 && wt.kth(1, 7, 3) == 3);
        assert(wt.count_leq(2, 5, 3) == 2 && wt.count_equal(1, 7, 6) == 1);
        assert(wt.count_leq(1, 7, 0) == 0 && wt.count_leq(1, 7, 100) == 7 && wt.count_equal(1, 7, 8) == 0);
        // the page's worked example: the root sends ranks 0..3 (values 1..4) left
        assert(wt.left[1] == vector<int>({0, 1, 1, 2, 2, 3, 3, 4}));
    }
    {
        WaveletTree wt({0, LLONG_MIN / 2, LLONG_MAX / 2});
        assert(wt.kth(1, 2, 1) == LLONG_MIN / 2 && wt.kth(1, 2, 2) == LLONG_MAX / 2 && wt.kth(2, 2, 1) == LLONG_MAX / 2);
        WaveletTree one({0, 7});
        assert(one.kth(1, 1, 1) == 7 && one.count_equal(1, 1, 7) == 1 && one.count_leq(1, 1, 6) == 0);
    }
    mt19937_64 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 30;
        long long span = round % 3 == 0 ? 2 : round % 3 == 1 ? 20 : 1000000000000LL;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        WaveletTree wt(a);
        vector<int> seq;
        for (int i = 1; i <= n; ++i) seq.push_back(int(lower_bound(wt.vals.begin(), wt.vals.end(), a[i]) - wt.vals.begin()));
        check_nodes(wt, 1, 0, wt.sigma - 1, seq);
        for (int q = 0; q < 30; ++q) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            vector<long long> s(a.begin() + l, a.begin() + r + 1);
            sort(s.begin(), s.end());
            int k = 1 + rng() % (r - l + 1);
            assert(wt.kth(l, r, k) == s[k - 1]);
            long long x = rng() % 2 ? a[1 + rng() % n] : (long long)(rng() % (2 * span + 3)) - span - 1;
            int leq = int(upper_bound(s.begin(), s.end(), x) - s.begin());
            int eq = leq - int(lower_bound(s.begin(), s.end(), x) - s.begin());
            assert(wt.count_leq(l, r, x) == leq);
            assert(wt.count_equal(l, r, x) == eq);
        }
    }
    cout << "wavelet-tree: ok\n";
    return 0;
}
