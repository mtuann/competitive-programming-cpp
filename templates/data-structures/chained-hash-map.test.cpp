// Stress test: ChainedHashMap (both hashes) behaves exactly like std::map on random operations, the load
// factor never exceeds max_load, every key sits in the bucket bucket(key), and the identity hash puts
// multiples of m into one bucket while splitmix64 spreads them.
#define main template_demo_main
#include "chained-hash-map.cpp"
#undef main

#include <cassert>
#include <climits>
#include <map>
#include <random>

void check_layout(ChainedHashMap &h) {
    size_t total = 0;
    for (size_t i = 0; i < h.b.size(); ++i)
        for (auto &kv : h.b[i]) {
            assert(h.bucket(kv.first) == i);
            ++total;
        }
    assert(total == h.size());
    assert(h.size() <= h.max_load * h.bucket_count());
}

int main() {
    mt19937_64 rng(20261202);
    for (int round = 0; round < 200; ++round) {
        bool mix = round % 2;
        ChainedHashMap h(1 + rng() % 7, mix);
        map<long long, long long> ref;
        long long range = (round % 3 == 0) ? 15 : (round % 3 == 1) ? 1000 : (long long)4e18;
        for (int op = 0; op < 400; ++op) {
            long long key = (long long)(rng() % (uint64_t)range) - range / 2;
            int type = rng() % 3;
            if (type == 0) {
                long long v = (long long)(rng() % 100);
                h.assign(key, v);
                ref[key] = v;
            } else if (type == 1) {
                assert(h.erase(key) == (ref.erase(key) == 1));
            } else {
                long long *p = h.find(key);
                auto it = ref.find(key);
                assert((p == nullptr) == (it == ref.end()));
                if (p) assert(*p == it->second);
            }
            assert(h.size() == ref.size());
        }
        check_layout(h);
    }

    // The demo numbers printed by main and shown on the topic page.
    {
        ChainedHashMap h(5, false);
        for (long long k : {12, 7, 22, 3, 17}) h.assign(k, k * 10);
        assert(h.bucket_count() == 5 && h.b[2].size() == 4 && *h.find(22) == 220);
        h.assign(8, 80);
        assert(h.bucket_count() == 11 && h.find(9) == nullptr && h.size() == 6);
        check_layout(h);
    }

    // Anti-hash pattern: with the identity hash and m fixed (max_load huge, no rehash), multiples of m share
    // bucket 0; splitmix64 spreads the same keys.
    {
        const int M = 1009, K = 2000;
        ChainedHashMap id(M, false), sm(M, true);
        id.max_load = sm.max_load = 1e9;
        for (int k = 1; k <= K; ++k) {
            id.assign((long long)k * M, k);
            sm.assign((long long)k * M, k);
        }
        assert(id.b[0].size() == (size_t)K);
        size_t longest = 0;
        for (auto &c : sm.b) longest = max(longest, c.size());
        assert(longest < 20);
    }

    // Edge: one bucket, extreme keys, erase of a missing key.
    ChainedHashMap e(1, false);
    assert(e.find(0) == nullptr && !e.erase(0));
    e.assign(LLONG_MIN, 1);
    e.assign(LLONG_MAX, 2);
    e.assign(-1, 3);
    assert(*e.find(LLONG_MIN) == 1 && *e.find(LLONG_MAX) == 2 && *e.find(-1) == 3 && e.size() == 3);
    check_layout(e);
    return 0;
}
