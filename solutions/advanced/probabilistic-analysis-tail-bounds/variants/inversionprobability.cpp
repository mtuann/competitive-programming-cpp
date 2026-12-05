// Problem: Inversion Probability
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1728
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/probabilistic-analysis-tail-bounds/inversionprobability/
//
// Same linearity-of-expectation argument as the main solution, without the closed form: for each pair a < b,
// loop over the value v of x_b and count the values u of x_a with u > v, which is max(0, r_a - v). The sum over v
// divided by r_a * r_b is P(x_a > x_b). O(n^2 r) = 4950 * 100 steps. Positions are 1..n as in the statement.

#include <algorithm>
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
    printf("%.6Lf\n", expected);   // printf rounds the stored value half to even, as the statement asks
    return 0;
}
