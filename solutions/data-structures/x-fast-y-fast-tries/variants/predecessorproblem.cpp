// Problem: Predecessor Problem
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/predecessor_problem
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/x-fast-y-fast-tries/predecessorproblem/
// Idea (the topic's own structure instead of the 64-ary bitset tree): a y-fast trie with W = 24 (2^24 > 10^7),
// templates/data-structures/y-fast-trie.cpp unchanged. The initial set is inserted key by key in increasing order
// (up to 10^7 inserts); query 3 is next_ge, query 4 is prev_le, NONE prints -1.
// Complexity: O(log W) expected per query, amortized O(1) extra per update; O(n) memory. Slower than the bitset tree
// (the 10^7 initial inserts dominate) but it does not depend on the universe being small.

#include <algorithm>
#include <cstdio>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

// ---- PrefixTable and XFastTrie<W>: the same code as x-fast-trie.cpp ----
struct PrefixTable {
    static constexpr uint64_t EMPTY = ~0ULL;
    struct Slot { uint64_t key; uint32_t a, b; };
    vector<Slot> tab;
    size_t used = 0, mask = 0;
    uint64_t seed;

    PrefixTable() : seed(chrono::steady_clock::now().time_since_epoch().count()) {
        tab.assign(16, {EMPTY, 0, 0});
        mask = 15;
    }
    uint64_t mix(uint64_t x) const {
        x += seed + 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t home(uint64_t k) const { return mix(k) & mask; }
    Slot* find(uint64_t k) {
        for (size_t i = home(k);; i = (i + 1) & mask) {
            if (tab[i].key == k) return &tab[i];
            if (tab[i].key == EMPTY) return nullptr;
        }
    }
    Slot* add(uint64_t k, uint32_t a, uint32_t b) {
        if (2 * (used + 1) > tab.size()) grow();
        size_t i = home(k);
        while (tab[i].key != EMPTY && tab[i].key != k) i = (i + 1) & mask;
        if (tab[i].key == EMPTY) tab[i] = {k, a, b}, used++;
        return &tab[i];
    }
    void erase(uint64_t k) {
        size_t i = home(k);
        while (tab[i].key != k) {
            if (tab[i].key == EMPTY) return;
            i = (i + 1) & mask;
        }
        for (size_t j = i;;) {
            j = (j + 1) & mask;
            if (tab[j].key == EMPTY) break;
            size_t h = home(tab[j].key);
            bool stays = i <= j ? (i < h && h <= j) : (i < h || h <= j);
            if (!stays) tab[i] = tab[j], i = j;
        }
        tab[i].key = EMPTY;
        used--;
    }
    void grow() {
        vector<Slot> old;
        old.swap(tab);
        tab.assign(old.size() * 2, {EMPTY, 0, 0});
        mask = tab.size() - 1;
        used = 0;
        for (const Slot& s : old)
            if (s.key != EMPTY) add(s.key, s.a, s.b);
    }
};

template <int W>
struct XFastTrie {
    static_assert(1 <= W && W <= 31, "keys must fit below 2^31");
    static constexpr uint32_t NONE = ~0U;
    PrefixTable t;
    int n = 0;

    static uint64_t code(uint32_t x, int d) { return (uint64_t(d == 0 ? 0 : x >> (W - d)) << 5) | d; }
    static int bit(uint32_t x, int d) { return (x >> (W - 1 - d)) & 1; }
    int size() const { return n; }
    bool contains(uint32_t x) { return t.find(code(x, W)) != nullptr; }
    int deepest(uint32_t x) {
        int lo = 0, hi = W;
        while (hi - lo > 1) {
            int mid = (lo + hi) / 2;
            if (t.find(code(x, mid))) lo = mid;
            else hi = mid;
        }
        return lo;
    }
    uint32_t next_ge(uint32_t x) {
        if (n == 0) return NONE;
        if (contains(x)) return x;
        int d = deepest(x);
        PrefixTable::Slot* u = t.find(code(x, d));
        if (bit(x, d) == 0) return u->a;
        return t.find(code(u->b, W))->b;
    }
    uint32_t prev_le(uint32_t x) {
        if (n == 0) return NONE;
        if (contains(x)) return x;
        int d = deepest(x);
        PrefixTable::Slot* u = t.find(code(x, d));
        if (bit(x, d) == 1) return u->b;
        return t.find(code(u->a, W))->a;
    }
    uint32_t succ(uint32_t x) { return x + 1 < (1U << W) ? next_ge(x + 1) : NONE; }
    uint32_t pred(uint32_t x) { return x > 0 ? prev_le(x - 1) : NONE; }
    bool insert(uint32_t x) {
        if (contains(x)) return false;
        uint32_t p = NONE, s = NONE;
        if (n > 0) {
            int d = deepest(x);
            PrefixTable::Slot* u = t.find(code(x, d));
            if (bit(x, d) == 0) s = u->a, p = t.find(code(s, W))->a;
            else p = u->b, s = t.find(code(p, W))->b;
        }
        t.add(code(x, W), p, s);
        if (p != NONE) t.find(code(p, W))->b = x;
        if (s != NONE) t.find(code(s, W))->a = x;
        for (int d = 0; d < W; d++) {
            PrefixTable::Slot* u = t.add(code(x, d), x, x);
            if (x < u->a) u->a = x;
            if (x > u->b) u->b = x;
        }
        n++;
        return true;
    }
    bool erase(uint32_t x) {
        PrefixTable::Slot* leaf = t.find(code(x, W));
        if (!leaf) return false;
        uint32_t p = leaf->a, s = leaf->b;
        t.erase(code(x, W));
        if (p != NONE) t.find(code(p, W))->b = s;
        if (s != NONE) t.find(code(s, W))->a = p;
        for (int d = W - 1; d >= 0; d--) {
            PrefixTable::Slot* u = t.find(code(x, d));
            if (u->a == x && u->b == x) { t.erase(code(x, d)); continue; }
            if (u->a == x) u->a = s;
            if (u->b == x) u->b = p;
        }
        n--;
        return true;
    }
};

// ---- the y-fast trie ----
template <int W>
struct YFastTrie {
    static constexpr uint32_t NONE = ~0U;
    static constexpr size_t HI = 2 * W, LO = (W + 3) / 4;  // bucket sizes: at most HI, at least LO
    XFastTrie<W> reps;              // the representatives r_i
    PrefixTable owner;              // r_i -> its bucket index (in a)
    vector<vector<uint32_t>> bk;    // the buckets, sorted
    vector<uint32_t> free_ids;
    int n = 0;

    YFastTrie() { reps.insert(0), owner.add(0, new_bucket(), 0); }

    int size() const { return n; }
    uint32_t new_bucket() {
        if (!free_ids.empty()) { uint32_t id = free_ids.back(); free_ids.pop_back(); return id; }
        bk.emplace_back();
        return uint32_t(bk.size() - 1);
    }
    uint32_t id_of(uint32_t r) { return owner.find(r)->a; }
    uint32_t rep_of(uint32_t x) { return reps.prev_le(x); }  // exists: r_0 = 0 <= x

    bool contains(uint32_t x) {
        const vector<uint32_t>& b = bk[id_of(rep_of(x))];
        return binary_search(b.begin(), b.end(), x);
    }

    uint32_t next_ge(uint32_t x) {
        uint32_t r = rep_of(x);
        const vector<uint32_t>& b = bk[id_of(r)];
        auto it = lower_bound(b.begin(), b.end(), x);
        if (it != b.end()) return *it;
        uint32_t s = reps.succ(r);                   // the next bucket is never empty
        return s == NONE ? NONE : bk[id_of(s)].front();
    }

    uint32_t prev_le(uint32_t x) {
        uint32_t r = rep_of(x);
        const vector<uint32_t>& b = bk[id_of(r)];
        auto it = upper_bound(b.begin(), b.end(), x);
        if (it != b.begin()) return *prev(it);
        uint32_t p = reps.pred(r);                   // the previous bucket is never empty
        return p == NONE ? NONE : bk[id_of(p)].back();
    }

    uint32_t succ(uint32_t x) { return x + 1 < (1U << W) ? next_ge(x + 1) : NONE; }
    uint32_t pred(uint32_t x) { return x > 0 ? prev_le(x - 1) : NONE; }

    bool insert(uint32_t x) {
        uint32_t id = id_of(rep_of(x));
        vector<uint32_t>& b = bk[id];
        auto it = lower_bound(b.begin(), b.end(), x);
        if (it != b.end() && *it == x) return false;
        b.insert(it, x);
        n++;
        if (b.size() > HI) split(id);
        return true;
    }

    bool erase(uint32_t x) {
        uint32_t r = rep_of(x), id = id_of(r);
        vector<uint32_t>& b = bk[id];
        auto it = lower_bound(b.begin(), b.end(), x);
        if (it == b.end() || *it != x) return false;
        b.erase(it);                                 // r stays: it is a boundary, not a key
        n--;
        if (b.size() < LO && reps.size() > 1) {     // too small: merge with a neighbor bucket
            uint32_t s = reps.succ(r);
            if (s == NONE) s = r, r = reps.pred(r);  // the last bucket merges into the one before it
            uint32_t into = id_of(r), from = id_of(s);
            bk[into].insert(bk[into].end(), bk[from].begin(), bk[from].end());
            vector<uint32_t>().swap(bk[from]);
            free_ids.push_back(from);
            reps.erase(s), owner.erase(s);
            if (bk[into].size() > HI) split(into);
        }
        return true;
    }

private:
    void split(uint32_t id) {                        // the upper half becomes a new bucket
        size_t half = bk[id].size() / 2;
        uint32_t nid = new_bucket();
        vector<uint32_t>& b = bk[id];                // take the reference after new_bucket (it may grow bk)
        bk[nid].assign(b.begin() + half, b.end());
        b.resize(half);
        uint32_t r = bk[nid].front();                // > every key left in b, < the next representative
        reps.insert(r), owner.add(r, nid, 0);
    }
};

static char T[10000001];

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    scanf("%s", T);
    static YFastTrie<24> s;
    for (int i = 0; i < n; ++i)
        if (T[i] == '1') s.insert((uint32_t)i);
    auto show = [](uint32_t v) { return v == YFastTrie<24>::NONE ? -1LL : (long long)v; };
    while (q--) {
        int c, k;
        scanf("%d %d", &c, &k);
        if (c == 0) s.insert(k);
        else if (c == 1) s.erase(k);
        else if (c == 2) printf("%d\n", s.contains(k) ? 1 : 0);
        else if (c == 3) printf("%lld\n", show(s.next_ge(k)));
        else printf("%lld\n", show(s.prev_le(k)));
    }
    return 0;
}
