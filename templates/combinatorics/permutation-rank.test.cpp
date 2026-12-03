// Stress test: kth_permutation / permutation_rank against next_permutation, and huge n with capped factorials.
#define main template_demo_main
#include "permutation-rank.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

int main() {
    // Every rank for n <= 8 against std::next_permutation (rank 0 = the identity).
    for (int n = 1; n <= 8; ++n) {
        vector<int> p(n);
        iota(p.begin(), p.end(), 1);
        long long r = 0;
        do {
            assert(kth_permutation(n, r) == p);
            assert(permutation_rank(p) == r);
            ++r;
        } while (next_permutation(p.begin(), p.end()));
        assert(r == fact_capped(n));
    }
    // The page's numbers.
    assert((kth_permutation(4, 14) == vector<int>{3, 2, 1, 4}));
    assert((kth_permutation(5, 41) == vector<int>{2, 4, 5, 3, 1}));       // CSES sample: k = 42
    assert(fact_capped(20) == 2432902008176640000LL && fact_capped(21) == LLONG_MAX);
    // n = 20: the last permutation and round trips at random ranks.
    {
        vector<int> last(20);
        iota(last.rbegin(), last.rend(), 1);
        assert(kth_permutation(20, fact_capped(20) - 1) == last);
        assert(permutation_rank(last) == fact_capped(20) - 1);
        mt19937_64 rng(20261202);
        for (int t = 0; t < 2000; ++t) {
            long long r = (long long)(rng() % (unsigned long long)fact_capped(20));
            assert(permutation_rank(kth_permutation(20, r)) == r);
        }
    }
    // Huge n: only the last positions move; the suffix equals the small case shifted.
    {
        int n = 1000000;
        long long r = 1000000000000000000LL;   // 1e18 < 20!: the last 20 positions move
        vector<int> p = kth_permutation(n, r);
        for (int i = 0; i < n - 20; ++i) assert(p[i] == i + 1);
        vector<int> tail(p.end() - 20, p.end());
        for (int& x : tail) x -= n - 20;
        assert(permutation_rank(tail) == r);
        vector<int> q = kth_permutation(25, LLONG_MAX - 1);   // m = 21 moves; 21! > LLONG_MAX - 1
        assert(q[0] == 1 && q[1] == 2 && q[2] == 3 && q[3] == 4);
    }
    cout << "permutation-rank: OK\n";
    return 0;
}
