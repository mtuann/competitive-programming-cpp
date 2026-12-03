// Stress test: FastSet (fast-set-64ary.cpp) against std::set for sizes around the level boundaries
// (1, 63, 64, 65, 4095, 4096, 4097, 64^3 + 1) and random sizes: insert, erase (also of missing keys),
// contains, next_ge (including i = n) and prev_le, with the invariant "bit j of level h + 1 is set iff
// word j of level h is non-zero" checked after every update on small sizes. Then n = 1e7 sparse keys.
#define main template_demo_main
#include "fast-set-64ary.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

static void check_levels(const FastSet& s) {
    for (int h = 0; h + 1 < s.lg; h++)
        for (size_t j = 0; j < s.a[h].size(); j++)
            assert(((s.a[h + 1][j >> 6] >> (j & 63)) & 1) == (s.a[h][j] != 0));
}

static void run(mt19937& g, int n, int ops, bool full) {
    FastSet s(n);
    set<int> ref;
    int lo = int(g() % n), width = 1 + int(g() % n);
    for (int it = 0; it < ops; it++) {
        int x = g() % 3 ? int(g() % n) : (lo + int(g() % width)) % n;
        int op = int(g() % 5);
        if (op == 0) s.insert(x), ref.insert(x);
        else if (op == 1) s.erase(x), ref.erase(x);
        else {
            assert(s.contains(x) == (ref.count(x) > 0));
            auto ge = ref.lower_bound(x), gt = ref.upper_bound(x);
            assert(s.next_ge(x) == (ge == ref.end() ? -1 : *ge));
            assert(s.prev_le(x) == (gt == ref.begin() ? -1 : *prev(gt)));
            assert(s.next_ge(n) == -1);
        }
        if (full && op <= 1) check_levels(s);
    }
}

int main() {
    mt19937 g(20261203);
    for (int n : {1, 2, 63, 64, 65, 127, 128, 129, 4095, 4096, 4097, 262145})
        for (int r = 0; r < 20; r++) run(g, n, 400, n <= 4097);
    for (int r = 0; r < 300; r++) run(g, 1 + int(g() % 9000), 300, true);

    const int n = 10000000;
    FastSet s(n);
    assert(s.lg == 4 && s.next_ge(0) == -1 && s.prev_le(n - 1) == -1);
    for (int x = 7; x < n; x += 1000003) s.insert(x);
    s.insert(n - 1);
    assert(s.next_ge(8) == 1000010 && s.prev_le(1000009) == 7 && s.next_ge(9000035) == n - 1);
    s.erase(n - 1);
    assert(s.next_ge(9000035) == -1 && s.prev_le(n - 1) == 9000034);
    cout << "ok\n";
    return 0;
}
