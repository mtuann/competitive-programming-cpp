// Problem: Ciel and Gondolas
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/321/E
// Topic: partition DP, divide and conquer DP, 2D prefix sums
// Statement: 1 <= n <= 4000, 1 <= k <= min(n, 800), u symmetric, u_ii = 0, 0 <= u_ij <= 9; 4 s, 512 MB.
// Idea: dp[g][i] = min_{k < i}(dp[g-1][k] + cost(k+1, i)), where cost(l, r)
// is the pairwise discomfort inside one contiguous group. Precompute cost(l, r)
// in O(1) with a 2D prefix sum, then compute each DP row in O(n log n) using
// monotone-opt divide-and-conquer optimization (cost has the quadrangle inequality because u >= 0).
// compute_dnc_row and partition_dp are templates/dp/divide-and-conquer-dp.cpp unchanged.
// Input is n^2 = 16 million digits: read it with one fread buffer (cin is too slow here, and the
// statement asks for fast input). Prefix sums fit in int: at most 9 * 4000^2 = 1.44e8.

#include <algorithm>
#include <cstdio>
#include <iostream>
#include <limits>
#include <vector>

using namespace std;

constexpr long long INF64 = numeric_limits<long long>::max() / 4;

// One layer: for every i in [left, right], cur[i] = min over k in [opt_left, min(i - 1, opt_right)]
// of prev[k] + cost(k + 1, i), and opt[i] = the leftmost k reaching it.
// Precondition: opt[i] of every i in [left, right] lies in [opt_left, opt_right].
template <class Cost>
void compute_dnc_row(int left, int right, int opt_left, int opt_right, const vector<long long> &prev,
                     vector<long long> &cur, vector<int> &opt, const Cost &cost) {
    if (left > right) return;
    int mid = (left + right) / 2;
    long long best = INF64;
    int best_k = opt_left;
    for (int k = opt_left; k <= min(mid - 1, opt_right); ++k) {
        long long cand = prev[k] + cost(k + 1, mid);
        if (cand < best) best = cand, best_k = k;  // strict: keep the leftmost best k
    }
    cur[mid] = best;
    opt[mid] = best_k;
    compute_dnc_row(left, mid - 1, opt_left, best_k, prev, cur, opt, cost);   // left half: k <= best_k
    compute_dnc_row(mid + 1, right, best_k, opt_right, prev, cur, opt, cost);  // right half: k >= best_k
}

// dp[g][i] = minimum total cost of splitting 1..i into g non-empty groups. Returns dp[groups][n].
template <class Cost>
long long partition_dp(int n, int groups, const Cost &cost, vector<vector<int>> *opt_out = nullptr) {
    vector<long long> prev(n + 1, INF64), cur(n + 1, INF64);
    vector<int> opt(n + 1, 0);
    if (opt_out) opt_out->assign(groups + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= n; ++i) prev[i] = cost(1, i);  // g = 1: one group 1..i (split k = 0)
    for (int g = 2; g <= groups; ++g) {
        fill(cur.begin(), cur.end(), INF64);  // dp[g][i] stays "impossible" for i < g
        compute_dnc_row(g, n, g - 1, n - 1, prev, cur, opt, cost);
        if (opt_out) (*opt_out)[g] = opt;
        swap(prev, cur);
    }
    return prev[n];
}

// Reads the next non-negative integer from stdin through a 64 KB buffer.
int read_int() {
    static char buf[1 << 16];
    static size_t len = 0, pos = 0;
    auto next = [&]() -> int {
        if (pos == len) {
            len = fread(buf, 1, sizeof buf, stdin);
            pos = 0;
            if (len == 0) return -1;
        }
        return buf[pos++];
    };
    int c = next();
    while (c != -1 && (c < '0' || c > '9')) c = next();
    int x = 0;
    while (c >= '0' && c <= '9') {
        x = x * 10 + (c - '0');
        c = next();
    }
    return x;
}

int main() {
    int n = read_int();
    int groups = read_int();

    // pref[i * (n + 1) + j] = sum of u[a][b] for a <= i, b <= j (1-based)
    const int w = n + 1;
    vector<int> pref((size_t)w * w, 0);
    for (int i = 1; i <= n; ++i) {
        for (int j = 1; j <= n; ++j) {
            pref[(size_t)i * w + j] = read_int() + pref[(size_t)(i - 1) * w + j] + pref[(size_t)i * w + j - 1] -
                                      pref[(size_t)(i - 1) * w + j - 1];
        }
    }
    auto at = [&](int i, int j) -> long long { return pref[(size_t)i * w + j]; };

    // cost(l, r) = sum of u over pairs inside l..r = half the block sum (each pair is counted twice)
    auto cost = [&](int l, int r) -> long long {
        long long twice = at(r, r) - at(l - 1, r) - at(r, l - 1) + at(l - 1, l - 1);
        return twice / 2;
    };

    cout << partition_dp(n, groups, cost) << '\n';
    return 0;
}
