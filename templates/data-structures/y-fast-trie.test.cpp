// Stress test: YFastTrie<W> (y-fast-trie.cpp) against std::set for W = 1..6 (every key of the universe,
// including 0 and 2^W - 1) and W = 31 (random keys, clusters, the two ends of the range): contains,
// insert, erase, next_ge, prev_le, succ, pred and size, with a structural check after every operation:
// r_0 = 0 is a representative; the buckets, read in representative order, are sorted, cover the keys
// exactly, and bucket i holds only keys in [r_i, r_{i+1}); every bucket has at most 2W keys and, when there
// are two buckets or more, at least LO keys. Then 2 * 10^5 sorted inserts and erases (splits and merges).
#define main template_demo_main
#include "y-fast-trie.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

template <int W>
void check(YFastTrie<W>& y, const set<uint32_t>& s) {
    using Y = YFastTrie<W>;
    assert(y.size() == (int)s.size() && y.reps.contains(0));
    vector<uint32_t> all;
    int buckets = 0;
    for (uint32_t r = 0; r != Y::NONE; r = y.reps.succ(r)) {
        uint32_t nx = y.reps.succ(r);
        const vector<uint32_t>& b = y.bk[y.id_of(r)];
        assert(b.size() <= Y::HI);
        for (size_t i = 0; i < b.size(); i++) {
            assert(b[i] >= r && (nx == Y::NONE || b[i] < nx));
            if (i) assert(b[i - 1] < b[i]);
            all.push_back(b[i]);
        }
        buckets++;
    }
    assert(buckets == y.reps.size());
    if (buckets > 1)
        for (uint32_t r = 0; r != Y::NONE; r = y.reps.succ(r)) assert(y.bk[y.id_of(r)].size() >= Y::LO);
    assert(all == vector<uint32_t>(s.begin(), s.end()));
    assert(y.bk.size() == size_t(buckets) + y.free_ids.size());
}

template <int W>
void rounds(mt19937& g, int count) {
    using Y = YFastTrie<W>;
    const uint64_t U = 1ULL << W;
    for (int r = 0; r < count; r++) {
        Y y;
        set<uint32_t> s;
        int ops = 30 + int(g() % 400);
        uint32_t base = uint32_t(g() % U), spread = uint32_t(1 + g() % min<uint64_t>(U, 200));
        int bias = int(g() % 3);  // 0: balanced, 1: insert-heavy (splits), 2: erase-heavy (merges)
        for (int i = 0; i < ops; i++) {
            uint32_t x;
            int shape = int(g() % 4);
            if (W <= 6 || shape == 0) x = uint32_t(g() % U);
            else if (shape == 1) x = uint32_t((base + g() % spread) % U);
            else if (shape == 2) x = uint32_t(g() % 8);
            else x = uint32_t(U - 1 - g() % 8);
            int op = int(g() % 6);
            bool ins = op <= 1 || (bias == 1 && op == 2), era = op == 2 ? bias != 1 : (bias == 2 && op == 3);
            if (ins) assert(y.insert(x) == s.insert(x).second);
            else if (era) assert(y.erase(x) == (s.erase(x) > 0));
            else {
                assert(y.contains(x) == (s.count(x) > 0));
                auto ge = s.lower_bound(x), gt = s.upper_bound(x);
                assert(y.next_ge(x) == (ge == s.end() ? Y::NONE : *ge));
                assert(y.succ(x) == (gt == s.end() ? Y::NONE : *gt));
                assert(y.prev_le(x) == (gt == s.begin() ? Y::NONE : *prev(gt)));
                assert(y.pred(x) == (ge == s.begin() ? Y::NONE : *prev(ge)));
            }
            check(y, s);
        }
        vector<uint32_t> keys(s.begin(), s.end());
        shuffle(keys.begin(), keys.end(), g);
        for (uint32_t x : keys) {
            assert(y.erase(x));
            s.erase(x);
            check(y, s);
        }
        assert(y.size() == 0 && y.reps.size() == 1 && y.next_ge(0) == Y::NONE && y.prev_le(uint32_t(U - 1)) == Y::NONE);
    }
}

int main() {
    mt19937 g(20261203);
    rounds<1>(g, 200);
    rounds<2>(g, 300);
    rounds<3>(g, 300);
    rounds<4>(g, 400);
    rounds<5>(g, 300);
    rounds<6>(g, 300);
    rounds<31>(g, 200);

    YFastTrie<31> y;
    const uint32_t n = 200000, gap = 5000;
    for (uint32_t i = 0; i < n; i++) assert(y.insert(i * gap));
    assert(y.reps.size() <= int(n / YFastTrie<31>::LO) + 1);
    for (uint32_t i = 0; i + 1 < n; i += 997) {
        assert(y.next_ge(i * gap + 1) == (i + 1) * gap && y.prev_le(i * gap + 1) == i * gap);
        assert(y.succ(i * gap) == (i + 1) * gap && y.pred((i + 1) * gap) == i * gap);
    }
    for (uint32_t i = 0; i < n; i += 2) assert(y.erase(i * gap));
    assert(y.size() == int(n / 2) && y.next_ge(0) == gap && y.prev_le(2 * gap) == gap);
    for (uint32_t i = 1; i < n; i += 2) assert(y.erase(i * gap));
    assert(y.size() == 0 && y.reps.size() == 1);
    cout << "ok\n";
    return 0;
}
