// Stress test: maximize_exact_k_nonadjacent against an O(nK) DP (exactly k non-adjacent picks)
// on random arrays with negative weights, many ties and every feasible k; the demo example.
#define main template_demo_main
#include "aliens-trick-nonadjacent-max.cpp"
#undef main

#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// best[i][j][t]: first i items, j picks, last item taken (t = 1) or not
__int128 brute(const vector<long long>& w, int k) {
    const __int128 NEG = -(static_cast<__int128>(1) << 100);
    int n = w.size();
    vector<vector<__int128>> skip(n + 1, vector<__int128>(k + 1, NEG)), take = skip;
    skip[0][0] = 0;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j <= k; ++j) {
            __int128 s = max(skip[i][j], take[i][j]);
            skip[i + 1][j] = max(skip[i + 1][j], s);
            if (j < k && skip[i][j] > NEG) take[i + 1][j + 1] = max(take[i + 1][j + 1], skip[i][j] + w[i]);
        }
    return max(skip[n][k], take[n][k]);
}

int main() {
    assert(maximize_exact_k_nonadjacent({3, 4, 5, 5, 6, 5}, 2) == 11);
    assert(maximize_exact_k_nonadjacent({7}, 1) == 7);
    assert(maximize_exact_k_nonadjacent({-5, -1, -5}, 2) == -10);  // forced: positions 1 and 3
    assert(maximize_exact_k_nonadjacent({5, 5, 5, 5}, 2) == 10);   // all ties
    for (int it = 0; it < 4000; ++it) {
        int n = (int)rnd(1, 12);
        long long V = it % 3 == 0 ? 3 : (it % 3 == 1 ? 1000 : 1000000000000LL);
        vector<long long> w(n);
        for (auto& x : w) x = rnd(-V, V);
        for (int k = 0; k <= (n + 1) / 2; ++k) {
            if (maximize_exact_k_nonadjacent(w, k) != brute(w, k)) {
                cerr << "mismatch n=" << n << " k=" << k << '\n';
                return 1;
            }
        }
    }
    // large values: the answer can exceed 64 bits only through intermediate penalties, never in the result
    vector<long long> big(200000);
    for (auto& x : big) x = rnd(0, 1000000000LL);
    __int128 r = maximize_exact_k_nonadjacent(big, 50000);
    assert(r > 0);
    cout << "ok\n";
    return 0;
}
