// Stress test for blelloch-exclusive-scan.cpp:
//  1. both scans equal the sequential left-to-right scan for n = 0..70 and random n up to 3000, with
//     addition (long long, values up to 1e12 in absolute value), max, and string concatenation (associative,
//     NOT commutative: catches any swap of operands) and 2x2 matrix products mod a prime (not commutative);
//  2. the costs are exact: Blelloch work 2(m - 1), span 2 log2 m + 1; Hillis-Steele work sum (n - d) over
//     d = 1, 2, 4, ... < n, span ceil(log2 n);
//  3. the counterexamples quoted on the page: subtraction is not associative (the tree gives 8 7 9 8 on
//     8 1 2 3 instead of 8 7 5 2), and Hillis-Steele updated in place in ascending order gives 1 2 4 6 on 1 1 1 1.
#define main template_demo_main
#include "blelloch-exclusive-scan.cpp"
#undef main

#include <array>
#include <cassert>
#include <random>
#include <string>

mt19937_64 trng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(trng() % (unsigned long long)(hi - lo + 1)); }

template <class T, class Op> vector<T> seq_exclusive(const vector<T>& a, Op op, T id) {
    vector<T> out;
    T acc = id;
    for (const T& x : a) out.push_back(acc), acc = op(acc, x);
    return out;
}
template <class T, class Op> vector<T> seq_inclusive(const vector<T>& a, Op op) {
    vector<T> out;
    for (size_t i = 0; i < a.size(); ++i) out.push_back(i ? op(out.back(), a[i]) : a[i]);
    return out;
}

using Mat = array<long long, 4>;
const long long MOD = 1000000007;
Mat mul(const Mat& x, const Mat& y) {
    return {(x[0] * y[0] + x[1] * y[2]) % MOD, (x[0] * y[1] + x[1] * y[3]) % MOD,
            (x[2] * y[0] + x[3] * y[2]) % MOD, (x[2] * y[1] + x[3] * y[3]) % MOD};
}

void check_costs(size_t n, const ParallelCost& b, const ParallelCost& h) {
    if (n == 0) return;
    long long m = 1, L = 0;
    while (m < (long long)n) m <<= 1, ++L;
    assert(b.work == 2 * (m - 1));
    assert(b.span == 2 * L + 1);
    long long hw = 0, hs = 0;
    for (long long d = 1; d < (long long)n; d <<= 1) hw += (long long)n - d, ++hs;
    assert(h.work == hw && h.span == hs);  // hs = ceil(log2 n)
}

void run(size_t n) {
    auto add = [](long long x, long long y) { return x + y; };
    auto mx = [](long long x, long long y) { return x > y ? x : y; };
    auto cat = [](const string& x, const string& y) { return x + y; };
    vector<long long> a(n);
    long long range = (trng() % 2) ? 1000000000000LL : 3;
    for (auto& x : a) x = rnd(-range, range);
    ParallelCost cb, ch;
    assert(blelloch_exclusive_scan(a, add, 0LL, &cb) == seq_exclusive(a, add, 0LL));
    assert(hillis_steele_inclusive_scan(a, add, &ch) == seq_inclusive(a, add));
    check_costs(n, cb, ch);
    const long long NEG = -(1LL << 62);
    assert(blelloch_exclusive_scan(a, mx, NEG) == seq_exclusive(a, mx, NEG));
    assert(hillis_steele_inclusive_scan(a, mx) == seq_inclusive(a, mx));
    if (n <= 300) {
        vector<string> s(n);
        for (size_t i = 0; i < n; ++i) s[i] = string(1, char('a' + i % 26));
        assert(blelloch_exclusive_scan(s, cat, string()) == seq_exclusive(s, cat, string()));
        assert(hillis_steele_inclusive_scan(s, cat) == seq_inclusive(s, cat));
    }
    vector<Mat> M(n);
    for (auto& x : M) x = {rnd(0, 9), rnd(0, 9), rnd(0, 9), rnd(0, 9)};
    const Mat I = {1, 0, 0, 1};
    assert(blelloch_exclusive_scan(M, mul, I) == seq_exclusive(M, mul, I));
    assert(hillis_steele_inclusive_scan(M, mul) == seq_inclusive(M, mul));
}

int main() {
    for (size_t n = 0; n <= 70; ++n)
        for (int rep = 0; rep < 5; ++rep) run(n);
    for (int rep = 0; rep < 60; ++rep) run((size_t)rnd(1, 3000));

    // the worked example of the page
    vector<long long> ex = {3, 1, 7, 0, 4, 1, 6, 3};
    auto add = [](long long x, long long y) { return x + y; };
    ParallelCost c;
    assert((blelloch_exclusive_scan(ex, add, 0LL, &c) == vector<long long>{0, 3, 4, 11, 11, 15, 16, 22}));
    assert(c.work == 14 && c.span == 7);

    // counterexample 1: subtraction is not associative; on 8 1 2 3 the left-to-right inclusive scan is
    // 8 7 5 2, the tree computes (8 - 1) - (2 - 3) = 8 for the last value
    auto sub = [](long long x, long long y) { return x - y; };
    vector<long long> d = {8, 1, 2, 3};
    assert(seq_inclusive(d, sub) == (vector<long long>{8, 7, 5, 2}));
    assert(hillis_steele_inclusive_scan(d, sub) == (vector<long long>{8, 7, 9, 8}));

    // counterexample 2: Hillis-Steele updated in place, ascending i, on 1 1 1 1 gives 1 2 4 6, not 1 2 3 4
    vector<long long> h = {1, 1, 1, 1};
    for (size_t s = 1; s < h.size(); s <<= 1)
        for (size_t i = s; i < h.size(); ++i) h[i] = h[i - s] + h[i];
    assert(h == (vector<long long>{1, 2, 4, 6}));
    puts("blelloch-exclusive-scan: all tests passed");
    return 0;
}
