// Stress test: quickselect vs sort on random arrays (many duplicates, sorted, reverse, all equal),
// checks the returned value, the nth_element post-condition and that a stays a permutation.
#define main template_demo_main
#include "quickselect.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <string>

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int round = 0; round < 30000; ++round) {
        int n = (int)rnd(1, 40);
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
        long long got = quickselect(a, k);
        assert(got == s[k] && a[k] == s[k]);
        for (int i = 0; i < k; ++i) assert(a[i] <= a[k]);
        for (int i = k + 1; i < n; ++i) assert(a[k] <= a[i]);
        vector<long long> t = a;
        sort(t.begin(), t.end());
        assert(t == s);
    }
    // strings and the k-th largest via rank n - 1 - k
    vector<string> w = {"pear", "fig", "apple", "kiwi", "date"};
    assert(quickselect(w, 0) == "apple");
    vector<int> b = {5, 1, 9, 3, 7};
    assert(quickselect(b, (int)b.size() - 1 - 1) == 7);  // 2nd largest
    // large all-equal and sorted inputs stay fast (three-way partition, random pivot)
    vector<int> eq(200000, 7), inc(200000);
    for (int i = 0; i < 200000; ++i) inc[i] = i;
    assert(quickselect(eq, 100000) == 7);
    assert(quickselect(inc, 100000) == 100000);
    cout << "quickselect: all tests passed\n";
    return 0;
}
