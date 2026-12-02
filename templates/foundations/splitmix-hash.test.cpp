// Stress test: unordered_map with SplitMixHash behaves exactly like std::map on random operations,
// splitmix64 matches the reference values, and keys that are multiples of a power of two
// (the classic anti-hash pattern) are spread over many buckets.
#define main template_demo_main
#include "splitmix-hash.cpp"
#undef main

#include <cassert>
#include <climits>
#include <map>
#include <random>
#include <set>

int main() {
    // Reference outputs of the splitmix64 step (seed 0 stream: x = 0, 1, 2 before the increment).
    assert(SplitMixHash::splitmix64(0) == 0xe220a8397b1dcdafULL);
    assert(SplitMixHash::splitmix64(0x9e3779b97f4a7c15ULL) == 0x6e789e6aa1b965f4ULL);

    // Same key -> same hash within one run (the seed is fixed after the first call).
    SplitMixHash h;
    assert(h(42) == h(42));

    mt19937_64 rng(20261202);
    for (int round = 0; round < 50; ++round) {
        unordered_map<long long, int, SplitMixHash> fast;
        map<long long, int> slow;
        long long range = (round % 2 == 0) ? 20 : (long long)4e18;
        for (int op = 0; op < 2000; ++op) {
            long long key = (long long)(rng() % (uint64_t)range) - range / 2;
            int type = rng() % 3;
            if (type == 0) {
                ++fast[key];
                ++slow[key];
            } else if (type == 1) {
                assert(fast.erase(key) == slow.erase(key));
            } else {
                assert(fast.count(key) == slow.count(key));
                if (slow.count(key)) assert(fast.at(key) == slow.at(key));
            }
            assert(fast.size() == slow.size());
        }
    }

    // Anti-hash pattern: keys k * 2^20. With the identity hash and a power-of-two bucket count
    // they would collide; with splitmix64 the buckets used should be close to the number of keys.
    {
        unordered_map<long long, int, SplitMixHash> m;
        const int K = 4096;
        for (int k = 0; k < K; ++k) m[(long long)k << 20] = k;
        set<size_t> buckets;
        for (auto &kv : m) buckets.insert(m.bucket(kv.first));
        assert((int)buckets.size() > K / 4);
    }

    // Edge: empty map, negative keys, the extreme values.
    unordered_map<long long, int, SplitMixHash> e;
    assert(e.empty() && e.count(0) == 0);
    e[LLONG_MIN] = 1;
    e[LLONG_MAX] = 2;
    e[-1] = 3;
    assert(e.size() == 3 && e[LLONG_MIN] == 1 && e[LLONG_MAX] == 2 && e[-1] == 3);
    return 0;
}
