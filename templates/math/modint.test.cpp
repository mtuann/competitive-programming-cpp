// Stress test: Mint<MOD> vs plain __int128 arithmetic: every pair for small primes, random and extreme values for
// 998244353, 10^9 + 7 and 2^31 - 1 (where v + o.v would overflow int); field laws, pow, inv, input and output.
#define main template_demo_main
#include "modint.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>
#include <sstream>

template <int MOD>
static int residue(__int128 x) {
    x %= MOD;
    return static_cast<int>(x < 0 ? x + MOD : x);
}

template <int MOD>
static void check_pair(long long a, long long b) {
    using M = Mint<MOD>;
    M x(a), y(b);
    assert(x.v == residue<MOD>(a) && y.v == residue<MOD>(b));
    assert((x + y).v == residue<MOD>((__int128)a + b));
    assert((x - y).v == residue<MOD>((__int128)a - b));
    assert((x * y).v == residue<MOD>((__int128)a * b));
    assert((-x).v == residue<MOD>(-(__int128)a));
    assert((x == y) == (x.v == y.v) && (x != y) == (x.v != y.v));
    if (y.v != 0) {
        assert((x / y) * y == x);
        assert(y * y.inv() == M(1));
    }
}

template <int MOD>
static void check_all_small() {
    for (int a = -2 * MOD; a <= 2 * MOD; ++a)
        for (int b = -2 * MOD; b <= 2 * MOD; ++b) check_pair<MOD>(a, b);
    for (int a = 0; a < MOD; ++a) {
        int slow = 1 % MOD;
        for (int e = 0; e <= 3 * MOD; ++e) {
            assert(Mint<MOD>(a).pow(e).v == slow);
            slow = slow * a % MOD;
        }
    }
}

template <int MOD>
static void check_random(mt19937_64 &rng) {
    const long long special[] = {0, 1, -1, 2, MOD - 1LL, MOD, MOD + 1LL, -(long long)MOD, LLONG_MAX, LLONG_MIN};
    for (long long a : special)
        for (long long b : special) check_pair<MOD>(a, b);
    for (int round = 0; round < 5000; ++round) {
        check_pair<MOD>(static_cast<long long>(rng()), static_cast<long long>(rng()));
        check_pair<MOD>(MOD - 1 - static_cast<long long>(rng() % 5), MOD - 1 - static_cast<long long>(rng() % 5));
        long long e = static_cast<long long>(rng() >> 2);
        Mint<MOD> a(static_cast<long long>(rng()));
        assert(a.pow(e) * a == a.pow(e + 1));
        if (a.v != 0) assert(a.pow(MOD - 1LL) == Mint<MOD>(1));
    }
}

int main() {
    check_all_small<2>();
    check_all_small<3>();
    check_all_small<7>();
    check_all_small<13>();
    mt19937_64 rng(20261227);
    check_random<998244353>(rng);
    check_random<1000000007>(rng);
    check_random<2147483647>(rng);
    // Mixed with plain integers, compound operators, a small DP: sum of C(40, k) = 2^40.
    mint total = 0, binomial = 1;
    for (int k = 0; k <= 40; ++k) {
        total += binomial;
        binomial = binomial * (40 - k) / (k + 1);
    }
    assert(total == mint(2).pow(40) && total == mint(1LL << 40));
    mint half = 1;
    half /= 2;
    half -= 1;
    assert(half + half == -1);
    stringstream io("-5 2000000014");
    mint a, b;
    io >> a >> b;
    stringstream out;
    out << a << ' ' << b;
    assert(out.str() == "1000000002 0");
    cout << "modint: ok\n";
    return 0;
}
