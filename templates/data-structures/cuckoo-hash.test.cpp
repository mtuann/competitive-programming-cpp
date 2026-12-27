// Stress test: CuckooHash behaves like std::map on random operations (small key ranges force many
// collisions, large ones force rebuilds), every key sits in one of its two slots, load stays <= 0.4.
#define main template_demo_main
#include "cuckoo-hash.cpp"
#undef main

#include <cassert>
#include <climits>
#include <map>

void check_layout(CuckooHash &h) {
    size_t total = 0;
    for (int s = 0; s < 2; ++s)
        for (size_t i = 0; i < h.m; ++i)
            if (h.t[s][i].used) {
                assert(h.pos(s, h.t[s][i].key) == i);
                ++total;
            }
    assert(total == h.size() && 5 * h.size() <= 4 * h.m);
}

int main() {
    mt19937_64 rng(20261202);
    for (int round = 0; round < 150; ++round) {
        CuckooHash h(1 + rng() % 4);
        map<long long, long long> ref;
        long long range = (round % 3 == 0) ? 20 : (round % 3 == 1) ? 3000 : (long long)4e18;
        for (int op = 0; op < 600; ++op) {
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
        for (auto &kv : ref) assert(h.find(kv.first) && *h.find(kv.first) == kv.second);
    }
    // Many inserts in a row (several doublings), then the demo numbers.
    {
        CuckooHash h(1);
        for (long long k = 0; k < 100000; ++k) h.assign(k * 7919, k);
        for (long long k = 0; k < 100000; ++k) assert(*h.find(k * 7919) == k);
        assert(h.find(-1) == nullptr);
        check_layout(h);
    }
    {
        CuckooHash h;
        for (long long k = 1; k <= 20; ++k) h.assign(k * 1000003, k);
        h.erase(5 * 1000003);
        assert(h.size() == 19 && *h.find(7 * 1000003) == 7 && h.find(5 * 1000003) == nullptr);
    }
    // Edge: extreme keys, erase of a missing key, re-insert after erase.
    CuckooHash e(1);
    assert(!e.erase(0));
    e.assign(LLONG_MIN, 1);
    e.assign(LLONG_MAX, 2);
    e.erase(LLONG_MIN);
    e.assign(LLONG_MIN, 3);
    assert(*e.find(LLONG_MIN) == 3 && *e.find(LLONG_MAX) == 2 && e.size() == 2);
    return 0;
}
