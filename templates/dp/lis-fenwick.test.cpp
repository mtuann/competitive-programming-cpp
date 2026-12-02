// Stress test: weighted_lis against the O(n^2) recurrence on random arrays (with ties and large weights).
#define main template_demo_main
#include "lis-fenwick.cpp"
#undef main

#include <cassert>
#include <random>

vector<long long> slow(const vector<long long> &a, const vector<long long> &w) {
    int n = a.size();
    vector<long long> dp(n);
    for (int i = 0; i < n; ++i) {
        dp[i] = w[i];
        for (int j = 0; j < i; ++j)
            if (a[j] < a[i]) dp[i] = max(dp[i], dp[j] + w[i]);
    }
    return dp;
}

int main() {
    assert(weighted_lis({}, {}).empty());
    assert(weighted_lis({5}, {7}) == vector<long long>{7});
    assert(weighted_lis({2, 2, 2}, {1, 1, 1}) == (vector<long long>{1, 1, 1}));   // strict: equal values do not chain
    {
        vector<long long> a = {7, 3, 5, 3, 6, 2, 9, 8}, ones(8, 1);
        assert(weighted_lis(a, ones) == (vector<long long>{1, 1, 2, 1, 3, 1, 4, 4}));
    }
    {
        vector<long long> a = {1, 2, 3}, w = {1000000000, 1000000000, 1000000000};
        assert(weighted_lis(a, w)[2] == 3000000000LL);   // sums exceed int
    }
    mt19937 rng(7);
    for (int round = 0; round < 2000; ++round) {
        int n = rng() % 40;
        long long span = round % 2 ? 5 : 1000000000;
        vector<long long> a(n), w(n);
        for (auto &x : a) x = (long long)(rng() % span) - span / 3;
        for (auto &x : w) x = 1 + rng() % 1000000000;
        assert(weighted_lis(a, w) == slow(a, w));
    }
    cout << "lis-fenwick: ok\n";
    return 0;
}
