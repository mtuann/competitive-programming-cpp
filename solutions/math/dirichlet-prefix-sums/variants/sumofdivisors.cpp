// Problem: Sum of Divisors  (variant: Dirichlet hyperbola method)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1082
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/dirichlet-prefix-sums/sumofdivisors/
// Idea: sum_{k <= n} sigma(k) = sum over pairs a * b <= n of b (b is the divisor, a the cofactor). With
// s = floor(sqrt(n)), every pair has a <= s or b <= s (or both), so by inclusion-exclusion
//   sum = sum_{a <= s} T(floor(n / a)) + sum_{b <= s} b * floor(n / b) - s * T(s),   T(x) = x (x + 1) / 2:
// the first sum takes all b for a small cofactor a, the second all a for a small divisor b, and the pairs with
// both a, b <= s were counted twice. Exactly s iterations, no blocks.
// Complexity: O(sqrt(n)) time (10^6 iterations at n = 10^12), O(1) memory.

#include <iostream>

using namespace std;

const long long MOD = 1000000007LL;

// 1 + 2 + ... + x modulo MOD (one factor is halved before the multiplication, so nothing overflows).
long long tri_mod(long long x) {
    long long a = x, b = x + 1;
    if (a % 2 == 0) a /= 2;
    else b /= 2;
    return (a % MOD) * (b % MOD) % MOD;
}

int main() {
    long long n;
    cin >> n;
    long long s = 0;
    while ((s + 1) * (s + 1) <= n) ++s;  // floor(sqrt(n)), at most 10^6 steps
    long long answer = 0;
    for (long long d = 1; d <= s; ++d) {
        long long q = n / d;
        answer = (answer + tri_mod(q)) % MOD;              // cofactor d, every divisor b <= q
        answer = (answer + d % MOD * (q % MOD)) % MOD;     // divisor d, every cofactor a <= q
    }
    answer = (answer - s % MOD * tri_mod(s) % MOD + MOD) % MOD;  // pairs with both factors <= s
    cout << answer << '\n';
    return 0;
}
