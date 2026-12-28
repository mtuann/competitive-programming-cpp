// Stress test: XorBasis against the set of all subset XORs (enumerated, n <= 12, small and wide
// values): insert's return value, dimension = log2 |span|, can_make, max_xor, min_nonzero, kth
// (the sorted span), the count 2^(n - rank) of subsets per value, and merge.
#define main template_demo_main
#include "xor-basis.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <map>
#include <random>
#include <set>

static mt19937_64 rng(31337);

int main() {
    {
        XorBasis b(3);
        assert(b.insert(8) && b.insert(2) && b.insert(14) && !b.insert(12));
        assert(b.basis[3] == 8 && b.basis[2] == 6 && b.basis[1] == 2 && b.basis[0] == 0);
        assert(b.max_xor() == 14 && b.dimension() == 3);
        assert(b.can_make(4) && !b.can_make(5));
        assert(b.kth(3) == 6);  // span sorted: 0 2 4 6 8 10 12 14
        assert(!b.can_make(16) && !b.can_make(1ULL << 63));  // wider than max_bit
    }
    {
        // {1, 1} merged with {2, 2}: 4 inputs, rank 2, so 4 subsets have XOR 0.
        XorBasis a(3), b(3);
        a.insert(1), a.insert(1), b.insert(2), b.insert(2);
        a.merge(b);
        assert(a.inserted == 4 && a.dimension() == 2);
    }
    for (int it = 0; it < 3000; ++it) {
        int n = 1 + rng() % 12;
        int width = (it % 3 == 0) ? 4 : (it % 3 == 1 ? 10 : 60);
        ull lim = (width == 60) ? 1000000000000000000ULL : (1ULL << width) - 1;
        vector<ull> a(n);
        for (auto& x : a) x = 1 + rng() % lim;
        if (n >= 3 && it % 4 == 0) a[2] = a[0] ^ a[1];  // a dependent value
        XorBasis b(60);
        set<ull> span = {0};
        for (ull x : a) {
            bool fresh = !span.count(x);
            assert(b.insert(x) == fresh);
            set<ull> next = span;
            for (ull s : span) next.insert(s ^ x);
            span = next;
        }
        map<ull, long long> ways;
        for (int mask = 0; mask < (1 << n); ++mask) {
            ull x = 0;
            for (int i = 0; i < n; ++i)
                if ((mask >> i) & 1) x ^= a[i];
            ++ways[x];
        }
        int r = b.dimension();
        assert((size_t)1 << r == span.size());
        assert(b.max_xor() == *span.rbegin());
        assert(b.min_nonzero() == (span.size() > 1 ? *next(span.begin()) : 0));
        vector<ull> sorted(span.begin(), span.end());
        for (size_t k = 0; k < sorted.size(); ++k) assert(b.kth(k) == sorted[k]);
        for (auto [x, c] : ways) assert(c == (1LL << (n - r)) && b.can_make(x));
        for (int t = 0; t < 20; ++t) {
            ull q = rng() % (lim + 1);
            assert(b.can_make(q) == (span.count(q) > 0));
        }
        // merge: two halves give the same span
        XorBasis left(60), right(60);
        for (int i = 0; i < n; ++i) (i % 2 ? right : left).insert(a[i]);
        left.merge(right);
        assert(left.dimension() == r && left.max_xor() == b.max_xor());
        // ... and the count 2^(inserted - rank) still holds: inserted covers both halves
        assert(left.inserted == n);
        for (auto [x, c] : ways) assert(left.can_make(x) && c == (1LL << (left.inserted - left.dimension())));
    }
    return 0;
}
