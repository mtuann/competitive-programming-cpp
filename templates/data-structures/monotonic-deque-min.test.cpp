// Stress test: sliding_window_min and MonotonicMinDeque vs direct loops on random arrays.
#define main template_demo_main
#include "monotonic-deque-min.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

int main() {
    // Edge cases: k out of range gives nothing; k = 1 copies the array; k = n is one window.
    assert(sliding_window_min(vector<int>{3, 1}, 0).empty());
    assert(sliding_window_min(vector<int>{3, 1}, 3).empty());
    assert(sliding_window_min(vector<int>{3, 1, 2}, 1) == vector<int>({3, 1, 2}));
    assert(sliding_window_min(vector<int>{3, 1, 2}, 3) == vector<int>({1}));
    // The worked example on the topic page.
    assert(sliding_window_min(vector<int>{1, 3, -1, -3, 5, 3, 6, 7}, 3) == vector<int>({-1, -3, -3, -3, 3, 3}));
    mt19937 rng(20261202);
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 20, k = 1 + rng() % n;
        long long span = (round % 2) ? 3 : 1000000000LL;
        vector<long long> a(n);
        for (auto &x : a) x = (long long)(rng() % (2 * span + 1)) - span;
        vector<long long> want;
        for (int l = 0; l + k <= n; ++l) want.push_back(*min_element(a.begin() + l, a.begin() + l + k));
        assert(sliding_window_min(a, k) == want);
        // A window whose left end jumps by random amounts (still never backwards).
        MonotonicMinDeque<long long> dq;
        int lo = 0;
        for (int i = 0; i < n; ++i) {
            dq.push(i, a[i]);
            lo = min(i, lo + (int)(rng() % 3));
            dq.expire(lo);
            assert(!dq.empty());
            assert(dq.get_min() == *min_element(a.begin() + lo, a.begin() + i + 1));
        }
    }
    cout << "monotonic-deque-min: ok\n";
    return 0;
}
