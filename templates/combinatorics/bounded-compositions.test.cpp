// Stress test: count_uniform, count_bounds_pie and count_bounds_dp against enumeration of every tuple.
#define main template_demo_main
#include "bounded-compositions.cpp"
#undef main

#include <cassert>
#include <random>

// Brute force: try every tuple with lo_i <= x_i <= hi_i (recursively) and count those with sum S.
static long long brute(const vector<long long>& lo, const vector<long long>& hi, long long S, size_t i = 0) {
    if (i == lo.size()) return S == 0 ? 1 : 0;
    long long cnt = 0;
    for (long long v = lo[i]; v <= hi[i] && v <= S; ++v) cnt += brute(lo, hi, S - v, i + 1);
    return cnt;
}

int main() {
    Binom B(2000);
    // The page's numbers.
    assert(count_uniform(3, 7, 1, 4, B) == 12);                       // overview: 15 positive solutions, 3 over the cap
    assert(count_uniform(3, 7, 0, 3, B) == 6);                        // C(9, 2) - 3 C(5, 2) = 36 - 30
    assert(count_uniform(3, 10, 1, 100, B) == 36);                    // C(9, 2): no cap binds
    assert(count_uniform(3, 10, 0, 4, B) == 6);                       // 66 - 63 + 3 (the inclusion-exclusion page)
    assert(count_uniform(2, 7, 1, 6, B) == 6 && count_uniform(1, 3, 1, 6, B) == 1);   // LeetCode samples 1, 2
    assert(count_uniform(30, 500, 1, 30, B) == 222616187);            // LeetCode sample 3
    assert(count_bounds_pie({0, 0}, {1, 3}, 3) == 2 && count_bounds_pie({0, 0}, {2, 2}, 4) == 1);
    assert(count_bounds_pie({0, 0, 0}, {1, 3, 2}, 5) == 3);           // Devu and Flowers samples
    vector<long long> row = count_bounds_dp({1, 1, 1}, {4, 4, 4}, 7);
    long long want[] = {0, 0, 0, 1, 3, 6, 10, 12};                    // the worked example's last row
    for (int s = 0; s <= 7; ++s) assert(row[s] == want[s]);
    assert(count_uniform(0, 0, 1, 2, B) == 1 && count_uniform(0, 3, 1, 2, B) == 0);
    assert(count_bounds_pie({}, {}, 0) == 1 && count_bounds_dp({}, {}, 2)[0] == 1 && count_bounds_dp({}, {}, 2)[2] == 0);
    // Random small instances: all three against enumeration.
    mt19937_64 rng(20261203);
    for (int round = 0; round < 4000; ++round) {
        int n = (int)(rng() % 6);
        vector<long long> lo(n), hi(n);
        vector<int> loi(n), hii(n);
        for (int i = 0; i < n; ++i) {
            lo[i] = (long long)(rng() % 4);
            hi[i] = lo[i] + (long long)(rng() % 6);
            loi[i] = (int)lo[i], hii[i] = (int)hi[i];
        }
        int S = (int)(rng() % 25);
        long long want_s = brute(lo, hi, S) % MOD;
        assert(count_bounds_pie(lo, hi, S) == want_s);
        vector<long long> all = count_bounds_dp(loi, hii, S);
        for (int s = 0; s <= S; ++s) assert(all[s] == brute(lo, hi, s) % MOD);
        long long l = (long long)(rng() % 4), h = l + (long long)(rng() % 6);
        vector<long long> ul(n, l), uh(n, h);
        assert(count_uniform(n, S, l, h, B) == brute(ul, uh, S) % MOD);
    }
    // Larger: the three agree modulo p where enumeration is impossible.
    for (int round = 0; round < 200; ++round) {
        int n = 1 + (int)(rng() % 12);
        int l = (int)(rng() % 5), h = l + (int)(rng() % 40);
        int S = (int)(rng() % 600);
        vector<int> loi(n, l), hii(n, h);
        vector<long long> lo(n, l), hi(n, h);
        long long u = count_uniform(n, S, l, h, B);
        assert(u == count_bounds_dp(loi, hii, S)[S] && u == count_bounds_pie(lo, hi, S));
    }
    // Huge S for the subset form (Devu and Flowers scale): no cap binds -> plain stars and bars C(S + n - 1, n - 1).
    {
        long long S = 100000000000000LL;   // 1e14
        vector<long long> lo(3, 0), hi(3, S);
        long long want3 = (S + 2) % MOD * ((S + 1) % MOD) % MOD * mod_pow(2, MOD - 2) % MOD;   // C(S + 2, 2)
        assert(count_bounds_pie(lo, hi, S) == want3);
    }
    cout << "bounded-compositions: OK\n";
    return 0;
}
