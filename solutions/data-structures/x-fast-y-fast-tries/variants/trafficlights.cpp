// Problem: Traffic Lights
// Judge: CSES 1163
// Source URL: https://cses.fi/problemset/task/1163
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/heaps-and-ordered-sets/trafficlights/
// Idea: the lights and the two ends 0, x form an ordered set; a new light p splits the gap between
// pred(p) and succ(p). Predecessor / successor come from an x-fast trie over [0, 2^30), the
// gap lengths live in a multiset whose largest element is the answer after each light.

#include <chrono>
#include <cstdint>
#include <cstdio>
#include <iostream>
#include <set>
#include <vector>

using namespace std;

// Open addressing with linear probing and backward-shift deletion, at most half full. The hash is
// splitmix64 of (key + a random seed chosen at start-up), so no fixed input can force long probe
// chains: each operation is O(1) expected, O(table size) in the (unlikely) worst case.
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
    // Returns the slot of k, creating it with (a, b) if absent. The pointer is valid until the next add.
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
        for (size_t j = i;;) {  // shift later entries of the probe chain back into the hole
            j = (j + 1) & mask;
            if (tab[j].key == EMPTY) break;
            size_t h = home(tab[j].key);
            bool stays = i <= j ? (i < h && h <= j) : (i < h || h <= j);
            if (!stays) tab[i] = tab[j], i = j;
        }
        tab[i].key = EMPTY;
        used--;
    }
    void reserve(size_t entries) {  // room for this many entries without growing
        size_t slots = tab.size();
        while (slots < 2 * entries) slots *= 2;
        if (slots > tab.size()) rebuild(slots);
    }
    void grow() { rebuild(tab.size() * 2); }
    void rebuild(size_t slots) {
        vector<Slot> old;
        old.swap(tab);
        tab.assign(slots, {EMPTY, 0, 0});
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
    PrefixTable t;  // (prefix, d) for d < W: a = min key, b = max key; (key, W): a = prev, b = next
    int n = 0;

    static uint64_t code(uint32_t x, int d) { return (uint64_t(d == 0 ? 0 : x >> (W - d)) << 5) | d; }
    static int bit(uint32_t x, int d) { return (x >> (W - 1 - d)) & 1; }  // the bit below level d

    int size() const { return n; }

    // Room for `keys` keys: levels 0..L hold at most 2 * keys prefixes, L = floor(log2 keys), and each
    // of the W - L levels below holds at most `keys`. Saves all the rebuilding while the table grows.
    void reserve(size_t keys) {
        int L = 0;
        while (L < W && (size_t(2) << L) <= keys) L++;
        t.reserve(keys * (W - L + 2));
    }

    bool contains(uint32_t x) { return t.find(code(x, W)) != nullptr; }

    // Deepest level d < W whose prefix of x is stored. Needs n > 0 and x not stored:
    // level 0 always matches, level W never does, and the stored prefixes of x are levels 0..d.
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
        if (bit(x, d) == 0) return u->a;      // only the 1-side exists: every key below u is > x
        return t.find(code(u->b, W))->b;      // only the 0-side: u's max is the predecessor; step right
    }

    uint32_t prev_le(uint32_t x) {
        if (n == 0) return NONE;
        if (contains(x)) return x;
        int d = deepest(x);
        PrefixTable::Slot* u = t.find(code(x, d));
        if (bit(x, d) == 1) return u->b;      // only the 0-side exists: every key below u is < x
        return t.find(code(u->a, W))->a;      // only the 1-side: u's min is the successor; step left
    }

    uint32_t succ(uint32_t x) { return x + 1 < (1U << W) ? next_ge(x + 1) : NONE; }
    uint32_t pred(uint32_t x) { return x > 0 ? prev_le(x - 1) : NONE; }

    bool insert(uint32_t x) {
        if (contains(x)) return false;
        uint32_t p = NONE, s = NONE;                   // the neighbors of x: one search finds both
        int d = -1;                                    // the deepest stored prefix of x (-1: empty trie)
        if (n > 0) {
            d = deepest(x);
            PrefixTable::Slot* u = t.find(code(x, d));
            if (bit(x, d) == 0) s = u->a, p = t.find(code(s, W))->a;
            else p = u->b, s = t.find(code(p, W))->b;
        }
        t.add(code(x, W), p, s);                       // link the new leaf between p and s
        if (p != NONE) t.find(code(p, W))->b = x;
        if (s != NONE) t.find(code(s, W))->a = x;
        for (int e = d + 1; e < W; e++) t.add(code(x, e), x, x);  // the prefixes below level d are new
        for (; d >= 0; d--) {                          // the others exist: widen [min, max], bottom up
            PrefixTable::Slot* u = t.find(code(x, d));
            if (u->a < x && x < u->b) break;           // x is inside, so it is inside every range above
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
        if (p != NONE) t.find(code(p, W))->b = s;      // unlink the leaf
        if (s != NONE) t.find(code(s, W))->a = p;
        for (int d = W - 1; d >= 0; d--) {
            PrefixTable::Slot* u = t.find(code(x, d));
            if (u->a == x && u->b == x) { t.erase(code(x, d)); continue; }  // x was its only key
            if (u->a == x) u->a = s;                   // a prefix's keys are contiguous in the list,
            if (u->b == x) u->b = p;                   // so its new min / max is x's neighbor
        }
        n--;
        return true;
    }
};

int main() {
    int x, n;
    if (scanf("%d %d", &x, &n) != 2) return 0;
    XFastTrie<30> lights;                     // 1e9 < 2^30
    lights.reserve(n + 2);
    lights.insert(0);
    lights.insert(x);
    multiset<int> gaps = {x};
    for (int i = 0; i < n; i++) {
        int p;
        scanf("%d", &p);
        int a = lights.pred(p), b = lights.succ(p);   // the gap (a, b) that p falls into
        gaps.erase(gaps.find(b - a));
        gaps.insert(p - a);
        gaps.insert(b - p);
        lights.insert(p);
        printf("%d%c", *gaps.rbegin(), i + 1 < n ? ' ' : '\n');
    }
    return 0;
}
