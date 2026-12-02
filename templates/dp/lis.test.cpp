// Stress test: lis_quadratic, lis_length (strict and non-decreasing) and lis_indices against an
// exhaustive search over all subsequences (n <= 12), plus edge cases and the page's worked example.
#define main template_demo_main
#include "lis.cpp"
#undef main

#include <cassert>
#include <random>

// Longest subsequence (by subsets) that is strictly increasing, or non-decreasing when strict = false.
int brute(const vector<long long> &a, bool strict) {
    int n = a.size(), best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        long long last = 0;
        int len = 0;
        bool ok = true;
        for (int i = 0; i < n && ok; ++i)
            if (mask >> i & 1) {
                if (len > 0 && (strict ? a[i] <= last : a[i] < last)) ok = false;
                last = a[i];
                ++len;
            }
        if (ok) best = max(best, len);
    }
    return best;
}

void check_indices(const vector<long long> &a, bool strict) {
    vector<int> s = lis_indices(a, strict);
    assert((int)s.size() == lis_length(a, strict));
    for (size_t k = 0; k + 1 < s.size(); ++k) {
        assert(0 <= s[k] && s[k] < s[k + 1] && s[k + 1] < (int)a.size());
        assert(strict ? a[s[k]] < a[s[k + 1]] : a[s[k]] <= a[s[k + 1]]);
    }
}

int main() {
    // Edge cases: empty, one element, all equal, sorted, reverse sorted, extreme values.
    assert(lis_length({}) == 0 && lis_indices({}).empty() && lis_quadratic({}).empty());
    assert(lis_length({5}) == 1 && lis_indices({5}) == vector<int>{0});
    assert(lis_length({4, 4, 4, 4}) == 1 && lis_length({4, 4, 4, 4}, false) == 4);
    assert(lis_length({1, 2, 3, 4, 5}) == 5 && lis_length({5, 4, 3, 2, 1}) == 1);
    assert(lis_length({1000000000, 1, 1000000000}) == 2);
    // Worked example on the topic page (CSES 1145 sample): tails ends as [2, 5, 6, 8].
    {
        vector<long long> a = {7, 3, 5, 3, 6, 2, 9, 8};
        assert(lis_quadratic(a) == (vector<int>{1, 1, 2, 1, 3, 1, 4, 4}));
        assert(lis_length(a) == 4 && lis_length(a, false) == 4);
        assert(lis_indices(a) == (vector<int>{1, 2, 4, 7}));   // 3 5 6 8
    }
    // Counterexample: tails is not a subsequence. a = 3 4 5 1: tails = [1, 4, 5], but 1 comes last.
    assert(lis_indices({3, 4, 5, 1}) == (vector<int>{0, 1, 2}));
    mt19937 rng(20261202);
    for (int round = 0; round < 3000; ++round) {
        int n = rng() % 13;
        long long span = (round % 3 == 0) ? 3 : (round % 3 == 1) ? 10 : 1000000000;
        vector<long long> a(n);
        for (auto &x : a) x = (long long)(rng() % span) - (round % 2 ? 0 : span / 2);
        int b = brute(a, true);
        vector<int> dp = lis_quadratic(a);
        assert((n == 0 ? 0 : *max_element(dp.begin(), dp.end())) == b);
        assert(lis_length(a) == b);
        assert(lis_length(a, false) == brute(a, false));
        check_indices(a, true);
        check_indices(a, false);
    }
    cout << "lis: ok\n";
    return 0;
}
