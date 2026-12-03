// Template: Divide and conquer DP (layered partition DP with a monotone best split).
// Signal: "split items 1..n into exactly G contiguous non-empty groups, minimize the sum of group costs":
//   dp[g][i] = min over g - 1 <= k < i of dp[g - 1][k] + cost(k + 1, i), with G * n^2 too slow.
// Condition: the LEFTMOST best split opt[g][i] is non-decreasing in i. It holds when cost satisfies the
//   quadrangle inequality cost(a, c) + cost(b, d) <= cost(a, d) + cost(b, c) for all a <= b <= c <= d.
// Assumes: items 1..n (1-based), dp over prefixes 0..n; cost(l, r) = cost of the group l..r (closed,
//   1 <= l <= r <= n) in O(1) and at most about 1e18; 1 <= groups <= n.
// Exposes: compute_dnc_row(left, right, opt_left, opt_right, prev, cur, opt, cost) fills cur[left..right];
//   partition_dp(n, groups, cost, opt_out = nullptr) returns dp[groups][n] (opt_out gets every opt[g][i]).
// Complexity: at most n * ceil(log2(n + 1)) + n cost calls per layer, O(groups * n log n) in all;
//   O(n) memory (plus groups * n ints when opt_out is asked for).
// Main trap: a cost without the quadrangle inequality gives a wrong minimum silently: test against the full scan.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/divide-and-conquer-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/divide-and-conquer-dp/cielandgondolas/

#include <algorithm>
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

int main() {
    // Demo: split a[1..6] into 3 contiguous groups, cost = (group sum)^2 (CSES Subarray Squares).
    vector<long long> a = {0, 2, 3, 1, 2, 2, 3}, S(a.size(), 0);
    int n = 6;
    for (int i = 1; i <= n; ++i) S[i] = S[i - 1] + a[i];
    auto cost = [&](int l, int r) { return (S[r] - S[l - 1]) * (S[r] - S[l - 1]); };
    cout << partition_dp(n, 3, cost) << '\n';  // 2 3 | 1 2 | 2 3 -> 25 + 9 + 25 = 59
    return 0;
}
