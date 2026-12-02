// Template: LIS with coordinate compression + a prefix-maximum Fenwick tree (weighted LIS).
// Signal: dp[i] = w[i] + max{dp[j] : j < i, a[j] < a[i]} with a twist tails cannot carry: weights (AtCoder DP Q), counts.
// Assumes: a, w, dp and ranks are 0-based; FenwickMax has the same 0-based inclusive public API as the Fenwick template
//   (prefix_max(r) = max over positions 0..r, r = -1 gives 0); its tree is 1-based inside (lowbit is 0 at 0).
// Exposes: weighted_lis(a, w) -> dp, where dp[i] = largest total weight of a strictly increasing
//   subsequence ending at a[i]. With every w[i] = 1, dp[i] is the plain LIS ending at i.
// Idea: scan i left to right; a Fenwick tree indexed by the RANK of a value stores the best dp seen so far
//   for that value, so "max over earlier j with a[j] < a[i]" is a prefix maximum over ranks < rank(a[i]).
// Complexity: O(n log n) time, O(n) memory.
// Main trap: equal values. Query ranks strictly below rank(a[i]) for a strictly increasing subsequence,
//   ranks up to and including it for a non-decreasing one; and long long for weight sums.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/longest-increasing-subsequence/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct FenwickMax {                               // prefix maximum; values only ever increase
    vector<long long> t;
    explicit FenwickMax(int n) : t(n + 1, 0) {}
    void raise(int i, long long v) {              // position i (0-based): t = max(t, v)
        for (++i; i < (int)t.size(); i += i & -i) t[i] = max(t[i], v);
    }
    long long prefix_max(int i) const {           // max over positions 0..i (0 when i = -1)
        long long r = 0;
        for (++i; i > 0; i -= i & -i) r = max(r, t[i]);
        return r;
    }
};

vector<long long> weighted_lis(const vector<long long> &a, const vector<long long> &w) {
    int n = a.size();
    vector<long long> vals(a);                    // coordinate compression: rank = position in vals
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    FenwickMax fw(vals.size());
    vector<long long> dp(n);
    for (int i = 0; i < n; ++i) {
        int r = lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin();   // 0-based rank
        dp[i] = w[i] + fw.prefix_max(r - 1);      // ranks 0..r-1 = values < a[i]
        fw.raise(r, dp[i]);
    }
    return dp;
}

int main() {
    vector<long long> a = {7, 3, 5, 3, 6, 2, 9, 8};
    vector<long long> ones(a.size(), 1);
    vector<long long> dp = weighted_lis(a, ones);
    cout << "LIS = " << *max_element(dp.begin(), dp.end()) << '\n';   // 4
    return 0;
}
