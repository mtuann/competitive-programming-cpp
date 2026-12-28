// Problem: Inversion Probability
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1728
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/probabilistic-analysis-tail-bounds/inversionprobability/
//
// The number of inversions is a sum of indicators, one per pair a < b ("x_a > x_b"). By linearity of
// expectation, E[inversions] = sum over a < b of P(x_a > x_b), and each probability is a count of pairs of
// values divided by r_a * r_b. Positions are 1..n as in the statement.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

const int D = 100;  // decimals kept

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> r(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &r[i]);
    vector<long long> d(D + 1);  // the sum in decimal: d[0] = integer part, d[i] = i-th decimal, carries are done at the end
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) {
            // #{(u, v) : 1 <= u <= r_a, 1 <= v <= r_b, u > v} = sum over v = 1..m of (r_a - v), m = min(r_a - 1, r_b)
            long long m = min(r[a] - 1, r[b]);
            long long count = m * r[a] - m * (m + 1) / 2;
            long long den = r[a] * r[b], rem = count;    // count < den: long division, digit by digit
            for (int i = 1; i <= D; ++i) rem *= 10, d[i] += rem / den, rem %= den;
        }
    // Round to 6 decimals, half to even, exactly. All denominators divide L^2, L = lcm(1..100) < 10^41, so a sum that is not
    // a tie is more than 10^-90 away from every tie. The cut digits lose less than 4950 * 10^-100: 10^-90 makes up for them.
    ++d[90];
    for (int i = D; i >= 1; --i) d[i - 1] += d[i] / 10, d[i] %= 10;
    long long k = d[0];
    for (int i = 1; i <= 6; ++i) k = 10 * k + d[i];
    bool above = d[7] > 5 || (d[7] == 5 && count_if(d.begin() + 8, d.begin() + 90, [](long long x) { return x != 0; }) > 0);
    bool tie = d[7] == 5 && !above;
    if (above || (tie && k % 2 == 1)) ++k;
    printf("%lld.%06lld\n", k / 1000000, k % 1000000);
    return 0;
}
