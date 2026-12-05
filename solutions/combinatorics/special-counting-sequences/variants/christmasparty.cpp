// Problem: Christmas Party
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1717
// Topic: derangements by inclusion-exclusion
// Idea: forcing a chosen set of j children to keep their own gift leaves (n - j)! permutations, so
//       D(n) = sum over j = 0..n of (-1)^j C(n, j) (n - j)! = sum over j of (-1)^j n! / j!.
//       The term n! / j! = (j + 1)(j + 2)...n is built from j = n down to 0 by one multiplication each: no inverses.
// Complexity: O(n) time, O(1) memory.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/special-counting-sequences/christmasparty/

#include <iostream>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

int main() {
    int n;
    cin >> n;
    long long term = 1, answer = 0;          // term = n! / j! for the current j, starting at j = n
    for (int j = n; j >= 0; --j) {
        answer = (j % 2 == 0) ? (answer + term) % MOD : (answer - term + MOD) % MOD;
        term = term * j % MOD;                // n! / (j - 1)! = (n! / j!) * j
    }
    cout << answer << '\n';
    return 0;
}
