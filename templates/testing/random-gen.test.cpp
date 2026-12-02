// Stress test: the random helpers stay in range, permutations and distinct values are what they
// claim, the same seed gives the same numbers, and the skeleton's edge mode stops with exit code 3.
#define main template_demo_main
#include "random-gen.cpp"
#undef main

#include <algorithm>
#include <cassert>

int main() {
    // rnd stays in [lo, hi] and hits every value of a small range.
    rng.seed(1);
    {
        vector<int> hit(7, 0);
        for (int i = 0; i < 2000; ++i) {
            long long x = rnd(-3, 3);
            assert(-3 <= x && x <= 3);
            hit[x + 3] = 1;
        }
        assert(count(hit.begin(), hit.end(), 1) == 7);
        assert(rnd(5, 5) == 5);
        long long big = rnd(1, 1000000000000000000LL);
        assert(1 <= big && big <= 1000000000000000000LL);
        long long full = rnd(-4000000000000000000LL, 4000000000000000000LL);
        assert(-4000000000000000000LL <= full && full <= 4000000000000000000LL);
    }
    // Same seed, same sequence (this is what makes a failing seed reproducible).
    {
        rng.seed(42);
        vector<long long> a = rnd_array(50, 1, 1000000000);
        rng.seed(42);
        vector<long long> b = rnd_array(50, 1, 1000000000);
        assert(a == b);
        rng.seed(43);
        assert(rnd_array(50, 1, 1000000000) != a);
    }
    for (int round = 0; round < 300; ++round) {
        rng.seed(round);
        int n = (int)rnd(0, 40);
        // rnd_permutation: every value 1..n exactly once.
        vector<long long> p = rnd_permutation(n);
        vector<long long> sorted_p = p;
        sort(sorted_p.begin(), sorted_p.end());
        for (int i = 0; i < n; ++i) assert(sorted_p[i] == i + 1);
        // rnd_distinct on a tight range (shuffle branch) and a wide range (set branch).
        for (long long hi : {(long long)n, (long long)n + 3, 1000000000LL}) {
            vector<long long> d = rnd_distinct(n, 1, hi);
            assert((int)d.size() == n);
            sort(d.begin(), d.end());
            assert(adjacent_find(d.begin(), d.end()) == d.end());
            for (long long x : d) assert(1 <= x && x <= hi);
        }
        // shuffle_vec keeps the multiset.
        vector<long long> a = rnd_array(n, 1, 3), b = a;
        shuffle_vec(b);
        sort(a.begin(), a.end());
        sort(b.begin(), b.end());
        assert(a == b);
    }
    // The skeleton: edge cases 1..5 exist, case 6 does not (exit code 3 in main).
    for (int k = 1; k <= 5; ++k) assert(edge(k));
    assert(!edge(6));
    return 0;
}
