// Stress test: predecessor (largest < x) and floor_leq (largest <= x) vs a linear scan, with duplicates.
#define main template_demo_main
#include "multiset-predecessor.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>

int main() {
    // The template's demo: {1, 2, 2, 4, 7}, x = 4 -> strict 2, floor 4; nothing below the minimum.
    {
        multiset<int> ms = {1, 2, 2, 4, 7};
        assert(*predecessor(ms, 4) == 2 && *floor_leq(ms, 4) == 4);
        assert(predecessor(ms, 1) == ms.end() && *floor_leq(ms, 1) == 1);
        assert(floor_leq(ms, 0) == ms.end() && *floor_leq(ms, 100) == 7);
        const multiset<int> &cms = ms;
        assert(*predecessor(cms, 3) == 2 && *floor_leq(cms, 2) == 2);
        multiset<int> empty;
        assert(predecessor(empty, 5) == empty.end() && floor_leq(empty, 5) == empty.end());
    }
    // Concert-Tickets style: take the floor, erase ONE copy, the duplicate stays.
    {
        multiset<int> ms = {5, 3, 7, 8, 5};
        auto it = floor_leq(ms, 6);
        assert(*it == 5);
        ms.erase(it);
        assert(ms.count(5) == 1 && *floor_leq(ms, 6) == 5);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 2000; ++round) {
        int n = rng() % 12;
        multiset<int> ms;
        vector<int> v;
        for (int i = 0; i < n; ++i) {
            int x = (int)(rng() % 11) - 5;
            ms.insert(x), v.push_back(x);
        }
        for (int x = -7; x <= 7; ++x) {
            int best_lt = INT32_MIN, best_le = INT32_MIN;
            for (int y : v) {
                if (y < x) best_lt = max(best_lt, y);
                if (y <= x) best_le = max(best_le, y);
            }
            auto a = predecessor(ms, x), b = floor_leq(ms, x);
            assert(best_lt == INT32_MIN ? a == ms.end() : (a != ms.end() && *a == best_lt));
            assert(best_le == INT32_MIN ? b == ms.end() : (b != ms.end() && *b == best_le));
        }
    }
    return 0;
}
