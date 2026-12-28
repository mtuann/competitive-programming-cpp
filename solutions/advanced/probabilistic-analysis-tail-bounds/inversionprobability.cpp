// Problem: Inversion Probability
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1728
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/probabilistic-analysis-tail-bounds/inversionprobability/
//
// The number of inversions is a sum of indicators, one per pair a < b ("x_a > x_b"). By linearity of
// expectation, E[inversions] = sum over a < b of P(x_a > x_b), and each probability is a count of pairs of
// values divided by r_a * r_b. Positions are 1..n as in the statement.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> r(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &r[i]);
    long double expected = 0;
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) {
            // #{(u, v) : 1 <= u <= r_a, 1 <= v <= r_b, u > v} = sum over v = 1..m of (r_a - v), m = min(r_a - 1, r_b)
            long long m = min(r[a] - 1, r[b]);
            long long count = m * r[a] - m * (m + 1) / 2;
            expected += (long double)count / (long double)(r[a] * r[b]);
        }
    // Round to 6 decimals, half to even. A tie such as 0.1390625 is stored a little above or below, so test for it.
    long double t = expected * 1e6L;             // the answer in millionths
    long long k = (long long)t;
    long double rest = t - k;
    if (fabsl(rest - 0.5L) < 1e-6L) k += k & 1;  // a tie, up to rounding error: go to the even neighbor
    else if (rest > 0.5L) ++k;
    printf("%lld.%06lld\n", k / 1000000, k % 1000000);
    return 0;
}
