// Stress test: bit-tricks primitives, subset_sums and for_each_submask vs direct loops.
#define main template_demo_main
#include "bit-tricks.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Primitives on the examples of the topic page.
    assert(lowbit(12) == 4 && lowest_index(12) == 2);
    assert(lowbit(22) == 2 && (22 ^ lowbit(22)) == 20);
    assert(lowbit(0) == 0 && popcount(0) == 0);
    assert(popcount(22) == 3);
    // Bits above 31 work because the helpers shift 1ULL.
    assert(has_bit(with_bit(0, 40), 40) && !has_bit(with_bit(0, 40), 8));
    assert(without_bit(~0ULL, 63) == (~0ULL >> 1));
    assert(lowbit(1ULL << 63) == (1ULL << 63) && lowest_index(1ULL << 63) == 63);

    mt19937_64 rng(20261201);
    for (int round = 0; round < 2000; ++round) {
        u64 m = rng();
        if (round % 3 == 0) m &= (1ULL << (rng() % 64)) - 1;  // also small masks
        int i = static_cast<int>(rng() % 64);
        assert(has_bit(m, i) == (((m / (1ULL << i)) % 2) == 1));
        assert(has_bit(with_bit(m, i), i) && !has_bit(without_bit(m, i), i));
        assert(has_bit(toggle_bit(m, i), i) != has_bit(m, i));
        assert(toggle_bit(toggle_bit(m, i), i) == m);
        for (int j = 0; j < 64; ++j)
            if (j != i) {
                assert(has_bit(with_bit(m, i), j) == has_bit(m, j));
                assert(has_bit(without_bit(m, i), j) == has_bit(m, j));
                assert(has_bit(toggle_bit(m, i), j) == has_bit(m, j));
            }
        int cnt = 0, low = -1;
        for (int j = 0; j < 64; ++j)
            if ((m >> j) & 1) {
                ++cnt;
                if (low < 0) low = j;
            }
        assert(popcount(m) == cnt);
        if (m) {
            assert(lowest_index(m) == low && lowbit(m) == (1ULL << low));
        }
    }

    // subset_sums against the definition, k = 0..12, values up to 1e9 (sums need long long).
    for (int round = 0; round < 300; ++round) {
        int k = static_cast<int>(rng() % 13);
        vector<long long> w(k);
        long long span = (round % 2) ? 10 : 1000000000LL;
        for (auto &x : w) x = static_cast<long long>(rng() % (2 * span + 1)) - span;
        vector<long long> sum = subset_sums(w);
        assert(sum.size() == (size_t(1) << k));
        for (size_t mask = 0; mask < sum.size(); ++mask) {
            long long direct = 0;
            for (int i = 0; i < k; ++i)
                if ((mask >> i) & 1) direct += w[i];
            assert(sum[mask] == direct);
        }
    }
    {
        vector<long long> w(20, 1000000000LL);
        assert(subset_sums(w).back() == 20000000000LL);
    }

    // for_each_submask: exactly the submasks, each once, strictly decreasing, ending at 0.
    for (u64 mask = 0; mask < (1u << 10); ++mask) {
        vector<u64> seen;
        for_each_submask(mask, [&](u64 s) { seen.push_back(s); });
        vector<u64> expect;
        for (u64 s = mask + 1; s-- > 0;)
            if ((s & mask) == s) expect.push_back(s);
        assert(seen == expect);
        assert(seen.size() == (size_t(1) << popcount(mask)));
    }
    // Total work of "every submask of every mask" over 4 bits is 3^4 = 81.
    {
        long long calls = 0;
        for (u64 mask = 0; mask < 16; ++mask) for_each_submask(mask, [&](u64) { ++calls; });
        assert(calls == 81);
    }
    // A wide mask: bits 0, 40 and 63.
    {
        u64 mask = 1ULL | (1ULL << 40) | (1ULL << 63);
        vector<u64> seen;
        for_each_submask(mask, [&](u64 s) { seen.push_back(s); });
        assert(seen.size() == 8 && seen.front() == mask && seen.back() == 0);
    }
    cout << "bit-tricks: ok\n";
    return 0;
}
