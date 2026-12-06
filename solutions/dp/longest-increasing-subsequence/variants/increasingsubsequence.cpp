// CSES 1145 Increasing Subsequence, second route: DP over values with a Fenwick tree of prefix maxima.
// Idea: dp[i] = 1 + max{ dp[j] : j < i, x_j < x_i } (the O(n^2) recurrence). Compress the values to ranks
// 1..m; scanning left to right, a Fenwick tree indexed by rank holds, for each rank, the best dp of an element
// with that value seen so far, so max over x_j < x_i is a prefix maximum over ranks 1..rank(x_i) - 1
// (strictly smaller: equal values do not extend each other). The answer is the overall maximum.
// This form also handles weighted LIS (add a weight instead of 1), which the tails array cannot.
// Complexity: O(n log n) time, O(n) memory.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/longest-increasing-subsequence/
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> x(n);
    for (int &v : x) cin >> v;
    vector<int> vals(x);
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = (int)vals.size();

    vector<int> fen(m + 1, 0);  // fen over ranks 1..m, prefix maximum
    auto query = [&](int i) {   // max over ranks 1..i
        int best = 0;
        for (; i > 0; i -= i & -i) best = max(best, fen[i]);
        return best;
    };
    auto update = [&](int i, int v) {
        for (; i <= m; i += i & -i) fen[i] = max(fen[i], v);
    };

    int answer = 0;
    for (int v : x) {
        int rank = int(lower_bound(vals.begin(), vals.end(), v) - vals.begin()) + 1;
        int dp = query(rank - 1) + 1;
        update(rank, dp);
        answer = max(answer, dp);
    }
    cout << answer << '\n';
    return 0;
}
