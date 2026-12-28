// Problem: Inversion Probability
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1728
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/probabilistic-analysis-tail-bounds/inversionprobability/
//
// Same linearity-of-expectation argument as the main solution, without the closed form: for each pair a < b,
// loop over the value v of x_b and count the values u of x_a with u > v, which is max(0, r_a - v). The sum over v
// divided by r_a * r_b is P(x_a > x_b). O(n^2 r) = 4950 * 100 steps. Positions are 1..n as in the statement.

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
            long long count = 0;
            for (long long v = 1; v <= r[b]; ++v) count += max(0LL, r[a] - v);  // values u of x_a above v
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
