// Stress test: count_by_cost (open-groups DP) vs every division of the items into groups, for every exact cost.
#define main template_demo_main
#include "open-groups-dp.cpp"
#undef main

#include <cassert>
#include <random>

// cnt[c] = number of divisions with total (max - min) exactly c, by restricted growth strings.
void brute(const vector<int> &t, int i, vector<int> &team, int used, vector<long long> &cnt) {
    int n = t.size();
    if (i == n) {
        long long pen = 0;
        for (int k = 0; k < used; ++k) {
            int lo = 1 << 30, hi = -1;
            for (int p = 0; p < n; ++p)
                if (team[p] == k) lo = min(lo, t[p]), hi = max(hi, t[p]);
            pen += hi - lo;
        }
        if (pen < (long long)cnt.size()) cnt[pen]++;
        return;
    }
    for (int k = 0; k <= used; ++k) {
        team[i] = k;
        brute(t, i + 1, team, max(used, k + 1), cnt);
    }
}

int main() {
    {
        vector<long long> w = count_by_cost({2, 5, 3}, 3);
        // {2}{3}{5} costs 0; {2,3}{5} 1; {2}{3,5} 2; {2,5}{3} and {2,3,5} both 3
        assert((w == vector<long long>{1, 1, 1, 2}));
    }
    mt19937_64 rng(12345);
    for (int it = 0; it < 400; ++it) {
        int n = 1 + rng() % 8, X = rng() % 25, V = 1 + rng() % 12;
        vector<int> t(n);
        for (int &v : t) v = rng() % V;
        vector<long long> want(X + 1, 0);
        vector<int> team(n, 0);
        brute(t, 0, team, 0, want);
        assert(count_by_cost(t, X) == want);
    }
    // all equal: every division costs 0, so ways[0] = Bell(n)
    assert(count_by_cost(vector<int>(9, 4), 0)[0] == 21147);
    cout << "open-groups-dp: all tests passed\n";
    return 0;
}
