// Stress test: first_true vs a linear scan on random monotone predicates.
#define main template_demo_main
#include "binary-search-first-true.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>
#include <algorithm>

int main() {
    mt19937_64 rng(2026);
    auto ceil_log2 = [](long long d) { int k = 0; while ((1LL << k) < d) ++k; return k; };

    // 1) Small ranges (also negative ones): the boundary t is anywhere in (l, r].
    for (int round = 0; round < 20000; ++round) {
        long long l = (long long)(rng() % 41) - 20;
        long long r = l + 1 + (long long)(rng() % 40);
        long long t = l + 1 + (long long)(rng() % (r - l));  // first good value
        int calls = 0;
        auto good = [&](long long x) {
            assert(l < x && x < r);  // never evaluates the sentinels
            ++calls;
            return x >= t;
        };
        long long got = first_true(l, r, good);
        long long brute = r;
        for (long long x = l + 1; x < r; ++x)
            if (x >= t) { brute = x; break; }
        assert(got == brute && got == t);
        assert(calls <= ceil_log2(r - l));
    }

    // 2) lower_bound / upper_bound on random sorted arrays with sentinels l = -1, r = n.
    for (int round = 0; round < 3000; ++round) {
        int n = (int)(rng() % 15);  // includes the empty array
        vector<int> a(n);
        for (int &v : a) v = (int)(rng() % 10);
        sort(a.begin(), a.end());
        for (int x = -1; x <= 10; ++x) {
            long long lb = first_true(-1, n, [&](long long i) { return a[i] >= x; });
            long long ub = first_true(-1, n, [&](long long i) { return a[i] > x; });
            assert(lb == lower_bound(a.begin(), a.end(), x) - a.begin());
            assert(ub == upper_bound(a.begin(), a.end(), x) - a.begin());
            assert(ub - lb == count(a.begin(), a.end(), x));
        }
    }

    // 3) Huge answer space: boundary up to 1e18, at most 60 calls.
    for (int round = 0; round < 2000; ++round) {
        long long r = 1000000000000000000LL;
        long long t = 1 + (long long)(rng() % (unsigned long long)r);
        int calls = 0;
        long long got = first_true(0, r, [&](long long x) { ++calls; return x >= t; });
        assert(got == t && calls <= 60);
    }

    // 4) Square-root example from the page: first x with x*x >= v.
    for (long long v = 1; v <= 5000; ++v) {
        long long got = first_true(0, v, [&](long long x) { return x * x >= v; });
        long long brute = 1;
        while (brute * brute < v) ++brute;
        assert(got == brute);
    }
    assert(first_true(0, 30, [](long long x) { return x * x >= 30; }) == 6);

    cout << "binary-search-first-true: ok\n";
    return 0;
}
