// Problem: Candy Lottery
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1727
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/probability/candylottery/
// Idea: the maximum M of n independent uniform values in 1..k has P(M <= m) = (m / k)^n (every child gets at
//       most m). Tail sums: E[M] = sum over m = 1..k of P(M >= m) = sum of 1 - ((m - 1) / k)^n.
//       O(k log n) with pow; printed with 6 decimals, ties rounded to even.

#include <cmath>
#include <cstdio>
#include <iostream>

using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    long double ans = 0;
    for (int m = 1; m <= k; ++m) ans += 1 - pow((long double)(m - 1) / k, n);  // P(M >= m)
    // Ties exist, e.g. n = 7, k = 10 gives exactly 9.1919575, which is stored a little below or above. Over all 10^4 inputs an
    // answer that is not a tie is more than 3 * 10^-5 millionths away from one, so the tolerance 10^-5 is safe here.
    long double t = ans * 1e6L;  // the answer in millionths
    long long q = (long long)t;
    long double rest = t - q;
    if (fabsl(rest - 0.5L) < 1e-5L) q += q & 1;  // a tie: go to the even neighbor
    else if (rest > 0.5L) ++q;
    printf("%lld.%06lld\n", q / 1000000, q % 1000000);
    return 0;
}
