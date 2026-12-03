// Problem: Kangaroo (CEOI 2016, day 1)
// Judge: oj.uz
// Source URL: https://oj.uz/problem/view/CEOI16_kangaroo
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/open-groups-dp/#insertion-dp-connected-components
// N cells in a row; the kangaroo starts in cell cs, ends in cell cf, visits every cell exactly once, and its jumps
// alternate direction (right, left, right, ... or left, right, ...). Count the routes modulo 1e9+7. N <= 2000.
// A route is a permutation p with p[1] = cs, p[N] = cf in which every inner element is a peak or a valley.
// Insert the cells 1..N in increasing order into a set of "components" (pieces of the final route, in order):
//   dp[i][j] = ways after inserting cells 1..i, with j components.
// Cell i = cs or cf: it is an end of the route: a new component at that end, or glued to the end component.
// Other cell i: a new component (it will be a valley) in one of the j - [i > cs] - [i > cf] free gaps (j = pieces
//   after it), or it merges two neighbouring pieces (it is a peak: both neighbours are smaller): from j + 1 pieces,
//   j neighbouring pairs. Gluing it to the side of a piece is not allowed (it would be neither peak nor valley).
// Answer dp[N][1]. O(N^2) time, O(N) memory per layer (kept as a full table here: 2001^2 * 8 bytes = 32 MB).
#include <iostream>
#include <vector>
using namespace std;

const long long MOD = 1000000007;

int main() {
    int n, cs, cf;
    cin >> n >> cs >> cf;
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 2, 0));
    dp[0][0] = 1;
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= i; ++j) {
            if (i == cs || i == cf) {
                dp[i][j] = (dp[i - 1][j - 1] + dp[i - 1][j]) % MOD;   // new end piece, or glue to the end piece
            } else {
                long long gaps = j - (i > cs) - (i > cf);              // places for a new piece
                long long v = dp[i - 1][j - 1] * max(gaps, 0LL) % MOD;
                v += dp[i - 1][j + 1] * j % MOD;                       // merge two neighbouring pieces: j ways
                dp[i][j] = v % MOD;
            }
        }
    cout << dp[n][1] << '\n';
    return 0;
}
