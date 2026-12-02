// Template: LIS with coordinate compression + a prefix-maximum Fenwick tree (weighted LIS).
// Signal: the O(n^2) recurrence dp[i] = w[i] + max{dp[j] : j < i, a[j] < a[i]} with an extra twist the tails
//   array cannot carry: weights (AtCoder DP Q Flowers), counting, or values per element.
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
    void raise(int i, long long v) {              // position i (1-based): t = max(t, v)
        for (; i < (int)t.size(); i += i & -i) t[i] = max(t[i], v);
    }
    long long query(int i) const {                // max over positions 1..i (0 when i = 0)
        long long r = 0;
        for (; i > 0; i -= i & -i) r = max(r, t[i]);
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
        dp[i] = w[i] + fw.query(r);               // ranks 0..r-1 = values < a[i] (1-based 1..r)
        fw.raise(r + 1, dp[i]);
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
