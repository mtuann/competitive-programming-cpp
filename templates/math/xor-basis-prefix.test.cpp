// Stress test: PrefixXorBasis against the brute-force span of a[l..r] (all subset XORs, ranges up to
// 10 elements) for every range of random arrays (n <= 40, values of 3, 8 and 60 bits, many repeats),
// both max_xor and can_make; then long arrays against a plain basis rebuilt for random ranges.
#define main template_demo_main
#include "xor-basis-prefix.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

static mt19937_64 rng(2026);

static unsigned long long plain_max(const vector<unsigned long long>& a, int l, int r, int B) {
    vector<unsigned long long> basis(B + 1, 0);
    for (int i = l; i <= r; ++i) {
        unsigned long long x = a[i];
        for (int b = B; b >= 0 && x; --b) {
            if (!((x >> b) & 1ULL)) continue;
            if (!basis[b]) { basis[b] = x; break; }
            x ^= basis[b];
        }
    }
    unsigned long long ans = 0;
    for (int b = B; b >= 0; --b)
        if ((ans ^ basis[b]) > ans) ans ^= basis[b];
    return ans;
}

int main() {
    {
        PrefixXorBasis pb(1, 3);
        pb.add(8);
        assert(pb.can_make(1, 1, 8) && !pb.can_make(1, 1, 16) && !pb.can_make(1, 1, 24));  // wider than max_bit
    }
    for (int it = 0; it < 600; ++it) {
        int n = 1 + rng() % 40;
        int B = (it % 3 == 0) ? 2 : (it % 3 == 1 ? 7 : 59);
        unsigned long long lim = (B == 59) ? (1ULL << 60) - 1 : (1ULL << (B + 1)) - 1;
        vector<unsigned long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (it % 5 == 0 && i > 2) ? a[i - 2] : rng() % (lim + 1);
        PrefixXorBasis pb(n, B);
        for (int i = 1; i <= n; ++i) pb.add(a[i]);
        for (int l = 1; l <= n; ++l)
            for (int r = l; r <= n && r < l + 10; ++r) {
                set<unsigned long long> span = {0};
                for (int i = l; i <= r; ++i) {
                    set<unsigned long long> nx = span;
                    for (auto s : span) nx.insert(s ^ a[i]);
                    span = nx;
                }
                assert(pb.max_xor(l, r) == *span.rbegin());
                for (int t = 0; t < 4; ++t) {
                    unsigned long long q = (t == 0) ? *span.rbegin() : rng() % (lim + 1);
                    assert(pb.can_make(l, r, q) == (span.count(q) > 0));
                }
            }
    }
    for (int it = 0; it < 30; ++it) {
        int n = 2000, B = 19;
        vector<unsigned long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = rng() % (1 << 20);
        PrefixXorBasis pb(n, B);
        for (int i = 1; i <= n; ++i) pb.add(a[i]);
        for (int q = 0; q < 200; ++q) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            if (q % 2) r = min(n, l + (int)(rng() % 25));
            assert(pb.max_xor(l, r) == plain_max(a, l, r, B));
        }
    }
    return 0;
}
