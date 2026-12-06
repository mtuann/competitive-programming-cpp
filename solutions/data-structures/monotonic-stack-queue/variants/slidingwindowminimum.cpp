// Problem: Sliding Window Minimum
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3221
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/slidingwindowminimum/
// Idea: block prefix / suffix minima instead of a deque. Cut the array into blocks of length k. A window [i, i + k - 1]
// covers the end of one block and the start of the next (or exactly one block), so its minimum is
// min(suf[i], pre[i + k - 1]), where suf[i] = min from i to the end of its block and pre[j] = min from the start of
// j's block to j. No data structure, only two passes; the price is storing the array (values < 2^31 fit in int).
// Convention: 0-based indices; x_0 = x, x_i = (a * x_{i-1} + b) mod c.
// Complexity: O(n) time, O(n) memory (3 int arrays of n: 120 MB at n = 1e7, inside 512 MB).

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, k;
    long long x, a, b, c;
    cin >> n >> k >> x >> a >> b >> c;

    vector<int> v(n), pre(n), suf(n);
    long long cur = x;
    for (int i = 0; i < n; ++i) {
        v[i] = (int)cur;  // x <= 1e9 and later values < c <= 1e9
        cur = (a * cur + b) % c;
    }
    for (int i = 0; i < n; ++i) pre[i] = (i % k == 0) ? v[i] : min(pre[i - 1], v[i]);
    for (int i = n - 1; i >= 0; --i) suf[i] = (i % k == k - 1 || i == n - 1) ? v[i] : min(suf[i + 1], v[i]);

    long long answer = 0;
    for (int i = 0; i + k <= n; ++i) answer ^= min(suf[i], pre[i + k - 1]);
    cout << answer << '\n';
    return 0;
}
