// USACO 2018 February Silver, Problem 1: Rest Stops (cpid 810).
// A trail of length L; Farmer John walks it at r_F seconds per meter without stopping; Bessie walks at
// r_B < r_F seconds per meter and may rest at the N stops (position x_i, tastiness c_i per second).
// She must never be behind Farmer John. Maximize the total tastiness.
// Limits: 1 <= L, r_F, r_B, c_i <= 1e6, 1 <= N <= 1e5, 0 < x_1 < ... < x_N < L.
// Greedy (extremal choice): rest only at a stop that is strictly tastier than every stop after it, and
// there rest as long as possible, i.e. until Farmer John catches up.
// Complexity: O(N) time, O(N) memory. The answer is at most L * (r_F - r_B) * max c <= 1e18: long long.
// Assumes: stops 0-based in input order (already sorted by position). The original judge reads
// reststops.in and writes reststops.out; this file uses standard input and output.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/greedy-foundations/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long L, rF, rB;
    int n;
    cin >> L >> n >> rF >> rB;
    vector<long long> x(n), c(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> c[i];

    vector<bool> best(n, false);  // best[i]: c[i] beats every stop after i
    long long ahead = 0;          // largest tastiness strictly after i
    for (int i = n - 1; i >= 0; --i) {
        if (c[i] > ahead) best[i] = true;
        ahead = max(ahead, c[i]);
    }

    long long total = 0, last = 0;  // last = position where the previous rest ended
    for (int i = 0; i < n; ++i) {
        if (!best[i]) continue;
        long long rest = (x[i] - last) * (rF - rB);  // seconds gained on Farmer John since `last`
        total += rest * c[i];
        last = x[i];
    }
    cout << total << '\n';
    return 0;
}
