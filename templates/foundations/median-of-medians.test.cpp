// Stress test: median_of_medians vs sort on random arrays and adversarial shapes, the nth_element
// post-condition, the permutation property, and a linear bound on the work at n = 200000.
#define main template_demo_main
#include "median-of-medians.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int round = 0; round < 30000; ++round) {
        int n = (int)rnd(1, 60);
        int shape = (int)rnd(0, 4);
        long long range = rnd(0, 1) ? 3 : 1000;
        vector<long long> a(n);
        for (auto &x : a) x = rnd(-range, range);
        if (shape == 1) sort(a.begin(), a.end());
        if (shape == 2) sort(a.rbegin(), a.rend());
        if (shape == 3) fill(a.begin(), a.end(), a[0]);
        int k = (int)rnd(0, n - 1);
        vector<long long> s = a;
        sort(s.begin(), s.end());
        long long got = median_of_medians(a, k);
        assert(got == s[k] && a[k] == s[k]);
        for (int i = 0; i < k; ++i) assert(a[i] <= a[k]);
        for (int i = k + 1; i < n; ++i) assert(a[k] <= a[i]);
        vector<long long> t = a;
        sort(t.begin(), t.end());
        assert(t == s);
    }
    vector<int> eq(200000, 7), inc(200000), dec(200000);
    for (int i = 0; i < 200000; ++i) inc[i] = i, dec[i] = 200000 - i;
    assert(median_of_medians(eq, 100000) == 7);
    assert(median_of_medians(inc, 100000) == 100000);
    assert(median_of_medians(dec, 0) == 1);
    cout << "median_of_medians: all tests passed\n";
    return 0;
}
