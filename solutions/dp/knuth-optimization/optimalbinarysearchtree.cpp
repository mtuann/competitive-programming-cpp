// Problem: Optimal Binary Search Tree
// Judge: UVa 10304
// Source URL: https://onlinejudge.org/index.php?option=com_onlinejudge&Itemid=8&page=show_problem&problem=1245
// Topic: interval DP (root form), Knuth optimization, prefix sums
// Idea: e[l][r] = min over l <= k <= r of e[l][k-1] + e[k+1][r] + W(l, r), e[l][l-1] = 0, where W(l, r) is the
//   total frequency of keys l..r and e = sum of f * (depth + 1): under the root k, every other key of [l, r]
//   sits one level deeper than in its own subtree, and the root counts f_k * 1, so W(l, r) is added once.
//   The statement counts depth from 0 (edges from the root), so the answer is e[1][n] - W(1, n).
//   W is a sum of non-negative frequencies: quadrangle inequality with equality, monotone on nested intervals,
//   so the largest best root satisfies root[l][r-1] <= root[l][r] <= root[l+1][r] (proof on the topic page).
// Convention: f[1..n], P[0] = 0, W(l, r) = P[r] - P[l-1]; e is (n+2) x (n+2) so e[l][l-1] and e[r+1][r] exist.
// Limits: n <= 250, 0 <= f <= 100, several instances until EOF; the answer is below 250 * 100 * 249 < 2^31,
//   long long anyway. O(n^2) per instance (the plain O(n^3) also fits; the window is the exercise).

#include <iostream>
#include <vector>

using namespace std;

long long solve(const vector<long long> &f) {  // f[1..n]
    int n = (int)f.size() - 1;
    vector<long long> P(n + 1, 0);
    for (int i = 1; i <= n; ++i) P[i] = P[i - 1] + f[i];
    vector<vector<long long>> e(n + 2, vector<long long>(n + 2, 0));
    vector<vector<int>> root(n + 2, vector<int>(n + 2, 0));
    for (int i = 1; i <= n; ++i) e[i][i] = f[i], root[i][i] = i;
    for (int len = 2; len <= n; ++len) {
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            long long best = -1;
            for (int k = root[l][r - 1]; k <= root[l + 1][r]; ++k) {
                long long cand = e[l][k - 1] + e[k + 1][r];
                if (best < 0 || cand <= best) best = cand, root[l][r] = k;
            }
            e[l][r] = best + P[r] - P[l - 1];
        }
    }
    return e[1][n] - P[n];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    while (cin >> n) {
        vector<long long> f(n + 1, 0);
        for (int i = 1; i <= n; ++i) cin >> f[i];
        cout << solve(f) << '\n';
    }
    return 0;
}
