// Problem: Christmas Party
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1717
// Topic: derangements (permutations without fixed points)
// Idea: D(n) = (n - 1)(D(n - 1) + D(n - 2)), D(0) = 1, D(1) = 0: child n gives to some child j (n - 1 choices);
//       either j gives back to n (D(n - 2)) or j takes over n's role of "must not get gift j" (D(n - 1)).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/special-counting-sequences/christmasparty/

#include <iostream>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

int main() {
    int n;
    cin >> n;
    long long d0 = 1, d1 = 0;                 // D(i - 2), D(i - 1) for i = 2; two values are enough
    for (int i = 2; i <= n; ++i) {
        long long d2 = (i - 1) * ((d1 + d0) % MOD) % MOD;
        d0 = d1;
        d1 = d2;
    }
    cout << (n == 0 ? 1 : d1) << '\n';
    return 0;
}
