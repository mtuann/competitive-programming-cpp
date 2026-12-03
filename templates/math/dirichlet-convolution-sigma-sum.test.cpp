// Stress test: quotient blocks, sum_range_mod, divisor_sum_prefix and divisor_count_prefix against
// an O(n log n) divisor sieve for every n <= 4000, against a second independent route for large n
// (block sum of floor(n / d) versus the hyperbola formula), plus the block invariants on random n up
// to 10^12 (the blocks tile [1, n], the quotient is constant inside each block and there are at most
// 2 * sqrt(n) of them).
#define main template_demo_main
#include "dirichlet-convolution-sigma-sum.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(90210);

static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// sum_{d = l}^{r} d, exact for the small ranges used here.
static long long exact_range(long long l, long long r) {
    long long s = 0;
    for (long long d = l; d <= r; ++d) s += d;
    return s;
}

int main() {
    const long long MOD = 1000000007LL;

    // 1. Small n against a divisor sieve.
    const int N = 4000;
    vector<long long> sigma(N + 1, 0), dcount(N + 1, 0);
    for (int d = 1; d <= N; ++d)
        for (int k = d; k <= N; k += d) {
            sigma[k] += d;
            dcount[k] += 1;
        }
    long long run_sigma = 0, run_d = 0;
    for (int n = 1; n <= N; ++n) {
        run_sigma += sigma[n];
        run_d += dcount[n];
        assert(divisor_sum_prefix(n, MOD) == run_sigma % MOD);
        assert(divisor_count_prefix(n) == run_d);
    }
    assert(divisor_sum_prefix(0, MOD) == 0 && divisor_count_prefix(0) == 0);
    assert(divisor_sum_prefix(1, MOD) == 1 && divisor_count_prefix(1) == 1);
    // The page's worked example: n = 20.
    assert(divisor_sum_prefix(20, MOD) == 339 && divisor_count_prefix(20) == 66);
    // The statement sample of CSES 1082.
    assert(divisor_sum_prefix(5, MOD) == 21);

    // 2. sum_range_mod and sum_1_to_n_mod on small ranges, and modulo a small modulus.
    for (int it = 0; it < 2000; ++it) {
        long long l = rnd(1, 300), r = rnd(l - 1, 400);
        long long want = exact_range(l, r);
        assert(sum_range_mod(l, r, MOD) == want % MOD);
        for (long long m : {1LL, 2LL, 97LL, 998244353LL}) assert(sum_range_mod(l, r, m) == want % m);
    }
    {
        long long n = 1000000000000LL;  // 10^12: n * (n + 1) / 2 needs 128 bits
        __int128 want = (__int128)n * (n + 1) / 2;
        assert(sum_1_to_n_mod(n, MOD) == (long long)(want % MOD));
    }

    // 3. Block invariants on random n, including the largest supported sizes.
    for (int it = 0; it < 60; ++it) {
        long long n = it < 20 ? rnd(1, 200) : (it < 40 ? rnd(1, 1000000) : rnd(1, 1000000000000LL));
        vector<QuotientBlock> blocks = quotient_blocks(n);
        assert(!blocks.empty());
        assert(blocks.front().l == 1 && blocks.back().r == n);
        long long s = 0;
        while ((s + 1) * (s + 1) <= n) ++s;
        assert((long long)blocks.size() <= 2 * s);
        long long floors = 0;
        for (size_t i = 0; i < blocks.size(); ++i) {
            const QuotientBlock& b = blocks[i];
            assert(b.l <= b.r);
            assert(n / b.l == b.q && n / b.r == b.q);        // constant inside the block
            if (b.r < n) assert(n / (b.r + 1) < b.q);        // maximal: the next d drops the quotient
            if (i) assert(blocks[i - 1].r + 1 == b.l);       // the blocks tile [1, n]
            floors += (b.r - b.l + 1) * b.q;
        }
        // Second route to sum_{k <= n} d(k): the blocks of floor(n / d) versus the hyperbola formula.
        assert(floors == divisor_count_prefix(n));
    }

    // 4. divisor_sum_prefix modulo a tiny modulus must agree with the exact value modulo it.
    for (int it = 0; it < 200; ++it) {
        long long n = rnd(1, 4000);
        long long exact = 0;
        for (int k = 1; k <= n; ++k) exact += sigma[k];
        for (long long m : {1LL, 2LL, 13LL, 1000000007LL}) assert(divisor_sum_prefix(n, m) == exact % m);
    }

    // 5. Large n: the identity sum_{d <= n} d * floor(n / d) == sum over blocks, computed the slow way
    //    for a size where the direct loop is still affordable.
    for (long long n : {999983LL, 1000000LL, 1048576LL}) {
        long long direct = 0;
        for (long long d = 1; d <= n; ++d) direct = (direct + (d % MOD) * ((n / d) % MOD)) % MOD;
        assert(divisor_sum_prefix(n, MOD) == direct);
    }

    // 6. The largest supported n: the modular block sum against an exact 128-bit sum over the same
    //    blocks (the true value is about 8.2 * 10^23, so only 128-bit arithmetic can hold it).
    //    A 64-bit arithmetic-progression sum inside the template fails here and nowhere smaller.
    {
        long long n = 1000000000000LL;
        __int128 exact = 0;
        for (const QuotientBlock& b : quotient_blocks(n)) {
            __int128 count = b.r - b.l + 1;
            __int128 total = (__int128)b.l + b.r;
            exact += (__int128)b.q * (count % 2 == 0 ? (count / 2) * total : count * (total / 2));
        }
        assert(divisor_sum_prefix(n, MOD) == (long long)(exact % MOD));
        assert(divisor_count_prefix(n) == 27785452449086LL);  // known value of sum_{k <= 10^12} d(k)
    }

    cout << "dirichlet-convolution-sigma-sum: all tests passed\n";
    return 0;
}
