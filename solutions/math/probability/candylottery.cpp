// Problem: Candy Lottery
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1727
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/probability/candylottery/
// Idea: the maximum M of n independent uniform values in 1..k has P(M <= m) = (m / k)^n (every child gets at
//       most m). Tail sums: E[M] = sum over m = 1..k of P(M >= m) = sum of 1 - ((m - 1) / k)^n.
//       O(k log n) with pow; printed with 6 decimals.

#include <cmath>
#include <iomanip>
#include <iostream>

using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    long double ans = 0;
    for (int m = 1; m <= k; ++m) ans += 1 - pow((long double)(m - 1) / k, n);  // P(M >= m)
    cout << fixed << setprecision(6) << ans << '\n';
    return 0;
}
