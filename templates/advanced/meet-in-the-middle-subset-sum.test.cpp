// Stress test: subset_sums / sorted_subset_sums / count_pairs_with_sum / count_subsets_with_sum
// against plain 2^n enumeration, plus the page's worked example and the overflow-sized cases.
#define main template_demo_main
#include "meet-in-the-middle-subset-sum.cpp"
#undef main

#include <cassert>
#include <random>

ll brute_count(const vector<ll> &a, ll x) {
    int n = a.size();
    ll cnt = 0;
    for (ll mask = 0; mask < (1LL << n); ++mask) {
        ll s = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) s += a[i];
        cnt += s == x;
    }
    return cnt;
}

ll brute_pairs(const vector<ll> &L, const vector<ll> &R, ll x) {
    ll cnt = 0;
    for (ll l : L)
        for (ll r : R) cnt += l + r == x;
    return cnt;
}

int main() {
    // the CSES sample and the page's worked example
    assert(count_subsets_with_sum({1, 2, 3, 2}, 5) == 3);
    assert(count_subsets_with_sum({1, 2, 3, 2, 2, 3}, 5) == 9);
    // sums[mask] is the sum over the bits of mask
    {
        vector<ll> a = {5, -2, 7};
        vector<ll> s = subset_sums(a);
        for (int mask = 0; mask < 8; ++mask) {
            ll want = 0;
            for (int i = 0; i < 3; ++i)
                if (mask >> i & 1) want += a[i];
            assert(s[mask] == want);
        }
    }
    // edge cases: one item, nothing matches, only the empty set, all equal, huge sums
    assert(count_subsets_with_sum({7}, 7) == 1);
    assert(count_subsets_with_sum({7}, 0) == 1);
    assert(count_subsets_with_sum({7}, 3) == 0);
    assert(count_subsets_with_sum({}, 0) == 1);
    assert(count_subsets_with_sum({1, 1}, 1) == 2);
    {
        vector<ll> ones(40, 1);
        assert(count_subsets_with_sum(ones, 20) == 137846528820LL);  // C(40, 20) > 2^31
    }
    {
        vector<ll> big(40, 1000000000);
        assert(count_subsets_with_sum(big, 20000000000LL) == 137846528820LL);  // half sums up to 2e10
        assert(count_subsets_with_sum(big, 1000000000) == 40);
    }
    mt19937_64 rng(2026);
    for (int it = 0; it < 3000; ++it) {
        int n = rng() % 13;
        int range = 1 + rng() % 6;
        bool neg = rng() % 3 == 0;
        vector<ll> a(n);
        for (ll &v : a) v = neg ? (ll)(rng() % (2 * range + 1)) - range : 1 + (ll)(rng() % range);
        ll x = (ll)(rng() % (n * range + 3)) - (neg ? n * range / 2 : 0);
        assert(count_subsets_with_sum(a, x) == brute_count(a, x));
        // sorted_subset_sums == sorted(subset_sums)
        vector<ll> s1 = subset_sums(a), s2 = sorted_subset_sums(a);
        sort(s1.begin(), s1.end());
        assert(s1 == s2);
        // count_pairs_with_sum on arbitrary sorted lists with many repeats
        vector<ll> L(rng() % 10), R(rng() % 10);
        for (ll &v : L) v = rng() % 5;
        for (ll &v : R) v = rng() % 5;
        sort(L.begin(), L.end());
        sort(R.begin(), R.end());
        ll t = rng() % 10;
        assert(count_pairs_with_sum(L, R, t) == brute_pairs(L, R, t));
    }
    cout << "meet-in-the-middle-subset-sum: all tests passed\n";
    return 0;
}
