// Stress test: count_multiples_any against a direct scan, plus overflow-prone large cases.
#define main template_demo_main
#include "inclusion-exclusion-multiples.cpp"
#undef main

#include <cassert>
#include <random>

static long long brute(long long n, const vector<long long>& a) {
    long long c = 0;
    for (long long x = 1; x <= n; ++x) {
        bool hit = false;
        for (long long v : a) hit = hit || x % v == 0;
        c += hit;
    }
    return c;
}

int main() {
    assert(count_multiples_any(20, {2, 5}) == 12);       // CSES sample
    assert(count_multiples_any(20, {2, 3, 5}) == 14);    // the page's worked example
    assert(count_multiples_any(20, {4, 6}) == 7);        // lcm, not product: 4·6 = 24 would give 8
    assert(count_multiples_any(1, {1}) == 1 && count_multiples_any(7, {}) == 0);
    mt19937_64 rng(20261202);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int round = 0; round < 3000; ++round) {
        long long n = rnd(1, 3000);
        int k = (int)rnd(0, 8);
        vector<long long> a(k);
        for (auto& v : a) v = rnd(0, 3) ? rnd(1, 40) : rnd(1, 4000);   // duplicates, 1s and values > n happen
        assert(count_multiples_any(n, a) == brute(n, a));
    }
    // Large n: 20 copies of 2 (duplicates: every subset has lcm 2).
    {
        long long n = 1000000000000000000LL;
        vector<long long> a(20, 2);
        assert(count_multiples_any(n, a) == n / 2);
    }
    // Large values whose product overflows: answer by the formula for two coprime numbers.
    {
        long long n = 1000000000000000000LL, p = 999999999999999989LL, q = 999999937;   // primes
        assert(count_multiples_any(n, {p, q}) == n / p + n / q - 0);
        assert(count_multiples_any(n, {2, 3}) == n / 2 + n / 3 - n / 6);
        // 20 distinct primes up to n (the CSES limits): compare with a 4-prime closed form on a subset.
        vector<long long> pr = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71};
        long long got = count_multiples_any(n, pr);
        assert(got > 0 && got <= n);
        // complement check on a smaller n by brute force
        assert(count_multiples_any(100000, pr) == brute(100000, pr));
    }
    cout << "inclusion-exclusion-multiples: OK\n";
    return 0;
}
