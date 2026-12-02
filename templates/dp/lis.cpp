// Template: longest increasing subsequence (LIS), three ways.
// Signal: "longest (strictly) increasing subsequence", "remove the fewest elements so the rest is sorted", "keep the original order", n up to 5e5.
// Assumes: a is 0-based; dp[i] and the returned indices are 0-based positions in a; tails[k] is for length k + 1; no ranges.
// Exposes:
//   lis_quadratic(a)       dp[i] = length of the longest increasing subsequence ending at a[i]; O(n^2).
//   lis_length(a, strict)  the LIS length with the tails array and lower_bound; O(n log n).
//                          strict = false gives the longest NON-DECREASING subsequence (upper_bound).
//   lis_indices(a, strict) the 0-based indices of one longest subsequence (parent links); O(n log n).
// Invariant: tails is strictly increasing (non-decreasing when strict = false), and tails[k] is the smallest
//   value that can end an increasing subsequence of length k + 1 among the elements read so far.
// Complexity: O(n log n) time, O(n) memory for lis_length / lis_indices.
// Main trap: tails is NOT an increasing subsequence of a (only its size is the answer); upper_bound vs
//   lower_bound decides strict vs non-decreasing.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/longest-increasing-subsequence/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/longest-increasing-subsequence/increasingsubsequence/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<int> lis_quadratic(const vector<long long> &a) {
    int n = a.size();
    vector<int> dp(n, 1);                         // a[i] alone has length 1
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < i; ++j)
            if (a[j] < a[i]) dp[i] = max(dp[i], dp[j] + 1);   // append a[i] after a[j]
    return dp;                                    // the answer is the maximum of dp
}

int lis_length(const vector<long long> &a, bool strict = true) {
    vector<long long> tails;                      // tails[k]: smallest end of a length-(k+1) subsequence
    for (long long x : a) {
        auto it = strict ? lower_bound(tails.begin(), tails.end(), x)    // first tail >= x
                         : upper_bound(tails.begin(), tails.end(), x);   // first tail >  x
        if (it == tails.end()) tails.push_back(x);  // x extends the longest subsequence
        else *it = x;                               // x is a smaller end for that length
    }
    return tails.size();
}

vector<int> lis_indices(const vector<long long> &a, bool strict = true) {
    int n = a.size();
    vector<long long> tails;
    vector<int> tail_at, parent(n, -1);          // tail_at[k]: index of tails[k]; parent: previous index
    for (int i = 0; i < n; ++i) {
        auto it = strict ? lower_bound(tails.begin(), tails.end(), a[i])
                         : upper_bound(tails.begin(), tails.end(), a[i]);
        int k = it - tails.begin();
        if (k == (int)tails.size()) {
            tails.push_back(a[i]);
            tail_at.push_back(i);
        } else {
            tails[k] = a[i];
            tail_at[k] = i;
        }
        parent[i] = k > 0 ? tail_at[k - 1] : -1;  // a[i] follows the current end of length k
    }
    vector<int> seq;
    for (int i = tail_at.empty() ? -1 : tail_at.back(); i != -1; i = parent[i]) seq.push_back(i);
    reverse(seq.begin(), seq.end());
    return seq;
}

int main() {
    vector<long long> a = {7, 3, 5, 3, 6, 2, 9, 8};
    vector<int> dp = lis_quadratic(a);
    cout << "dp:";
    for (int v : dp) cout << ' ' << v;
    cout << "\nstrict LIS = " << lis_length(a) << ", non-decreasing = " << lis_length(a, false) << "\nindices:";
    for (int i : lis_indices(a)) cout << ' ' << i;
    cout << '\n';
    return 0;
}
