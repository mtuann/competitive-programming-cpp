// Stress test: last_false vs a linear scan on random monotone predicates.
#define main template_demo_main
#include "binary-search-last-false.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>
#include <algorithm>

int main() {
    mt19937_64 rng(2027);

    // 1) Small ranges (also negative ones): last bad value is anywhere in [l, r).
    for (int round = 0; round < 20000; ++round) {
        long long l = (long long)(rng() % 41) - 20;
        long long r = l + 1 + (long long)(rng() % 40);
        long long t = l + 1 + (long long)(rng() % (r - l));  // first good value
        auto good = [&](long long x) {
            assert(l < x && x < r);  // never evaluates the sentinels
            return x >= t;
        };
        long long got = last_false(l, r, good);
        long long brute = l;
        for (long long x = l + 1; x < r; ++x)
            if (!(x >= t)) brute = x;
        assert(got == brute && got == t - 1);
    }

    // 2) Last index with a[i] < x and a[i] <= x on sorted arrays (l = -1, r = n).
    for (int round = 0; round < 3000; ++round) {
        int n = (int)(rng() % 15);
        vector<int> a(n);
        for (int &v : a) v = (int)(rng() % 10);
        sort(a.begin(), a.end());
        for (int x = -1; x <= 10; ++x) {
            long long last_less = last_false(-1, n, [&](long long i) { return a[i] >= x; });
            long long last_leq = last_false(-1, n, [&](long long i) { return a[i] > x; });
            assert(last_less == (lower_bound(a.begin(), a.end(), x) - a.begin()) - 1);
            assert(last_leq == (upper_bound(a.begin(), a.end(), x) - a.begin()) - 1);
        }
    }

    // 3) Maximum feasible answer: feasible(x) = x*x <= v, so call last_false with !feasible.
    for (long long v = 0; v <= 5000; ++v) {
        long long got = last_false(0, v + 1, [&](long long x) { return !(x * x <= v); });
        long long brute = 0;
        while ((brute + 1) * (brute + 1) <= v) ++brute;
        assert(got == brute);
    }
    assert(last_false(0, 30, [](long long x) { return x * x >= 30; }) == 5);

    cout << "binary-search-last-false: ok\n";
    return 0;
}
