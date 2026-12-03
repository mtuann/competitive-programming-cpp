// Stress test: XFastTrie<W> (x-fast-trie.cpp) against std::set for W = 1..6 (every key of the universe
// is hit, including 0 and 2^W - 1) and W = 31 (random keys, clustered keys, the two ends of the range):
// contains, insert, erase, next_ge, prev_le, succ, pred and size, with a full structural check of the
// hash table after every operation (exactly the stored prefixes, each with its true min / max, and the
// leaf list in sorted order). Then a sorted fill and erase of 2 * 10^5 keys to exercise table growth.
#define main template_demo_main
#include "x-fast-trie.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

template <int W>
void check_table(XFastTrie<W>& t, const set<uint32_t>& s) {
    using X = XFastTrie<W>;
    map<uint64_t, pair<uint32_t, uint32_t>> expect;  // code -> (a, b)
    for (uint32_t x : s)
        for (int d = 0; d < W; d++) {
            auto it = expect.find(X::code(x, d));
            if (it == expect.end()) expect[X::code(x, d)] = {x, x};
            else it->second.first = min(it->second.first, x), it->second.second = max(it->second.second, x);
        }
    uint32_t prev = X::NONE;
    for (auto it = s.begin(); it != s.end(); ++it) {
        auto nx = next(it);
        expect[X::code(*it, W)] = {prev, nx == s.end() ? X::NONE : *nx};
        prev = *it;
    }
    assert(t.t.used == expect.size());
    for (auto& [k, v] : expect) {
        auto* slot = t.t.find(k);
        assert(slot && slot->a == v.first && slot->b == v.second);
    }
    assert(t.size() == (int)s.size());
}

template <int W>
void rounds(mt19937& g, int count, bool full_check) {
    using X = XFastTrie<W>;
    const uint64_t U = 1ULL << W;
    for (int r = 0; r < count; r++) {
        X t;
        set<uint32_t> s;
        int ops = 30 + int(g() % 200);
        uint32_t base = uint32_t(g() % U), spread = uint32_t(1 + g() % min<uint64_t>(U, 64));
        for (int i = 0; i < ops; i++) {
            uint32_t x;
            int shape = int(g() % 4);
            if (W <= 6 || shape == 0) x = uint32_t(g() % U);
            else if (shape == 1) x = uint32_t((base + g() % spread) % U);   // a cluster: long shared prefixes
            else if (shape == 2) x = uint32_t(g() % 8);                      // the bottom of the range
            else x = uint32_t(U - 1 - g() % 8);                              // the top of the range
            int op = int(g() % 6);
            if (op <= 1) assert(t.insert(x) == s.insert(x).second);
            else if (op == 2) assert(t.erase(x) == (s.erase(x) > 0));
            else {
                assert(t.contains(x) == (s.count(x) > 0));
                auto ge = s.lower_bound(x), gt = s.upper_bound(x);
                assert(t.next_ge(x) == (ge == s.end() ? X::NONE : *ge));
                assert(t.succ(x) == (gt == s.end() ? X::NONE : *gt));
                assert(t.prev_le(x) == (gt == s.begin() ? X::NONE : *prev(gt)));
                assert(t.pred(x) == (ge == s.begin() ? X::NONE : *prev(ge)));
            }
            if (full_check) check_table(t, s);
        }
        for (uint32_t x : vector<uint32_t>(s.begin(), s.end())) {
            assert(t.erase(x));
            s.erase(x);
            if (full_check) check_table(t, s);
        }
        assert(t.size() == 0 && t.t.used == 0 && t.next_ge(0) == X::NONE && t.prev_le(uint32_t(U - 1)) == X::NONE);
    }
}

int main() {
    mt19937 g(20261203);
    rounds<1>(g, 200, true);
    rounds<2>(g, 300, true);
    rounds<3>(g, 300, true);
    rounds<4>(g, 400, true);
    rounds<5>(g, 300, true);
    rounds<6>(g, 300, true);
    rounds<31>(g, 300, true);

    // growth and shrink: sorted fill of 2e5 keys spaced 5000 apart, queries between them, erase all
    XFastTrie<31> t;
    const uint32_t n = 200000, gap = 5000;
    for (uint32_t i = 0; i < n; i++) assert(t.insert(i * gap));
    for (uint32_t i = 0; i + 1 < n; i += 997) {
        assert(t.next_ge(i * gap + 1) == (i + 1) * gap && t.prev_le(i * gap + 1) == i * gap);
        assert(t.succ(i * gap) == (i + 1) * gap && t.pred((i + 1) * gap) == i * gap);
    }
    for (uint32_t i = 0; i < n; i += 2) assert(t.erase(i * gap));
    assert(t.size() == int(n / 2) && t.next_ge(0) == gap && t.prev_le(2 * gap) == gap);
    for (uint32_t i = 1; i < n; i += 2) assert(t.erase(i * gap));
    assert(t.size() == 0 && t.t.used == 0);
    cout << "ok\n";
    return 0;
}
