// Problem: Counting Grids
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2210
// Topic: Burnside's lemma over the four rotations of a square grid
// Idea: identity has n^2 cycles of cells; the 180-degree turn has ceil(n^2 / 2); the 90- and 270-degree turns
//       have ceil(n^2 / 4) (4-cycles plus the centre when n is odd). Answer = (2^c0 + 2^c90 + 2^c180 + 2^c270) / 4.
// Note: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/burnside-polya/#grids-up-to-rotation

#include <iostream>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

long long mod_pow(long long base, long long exp) {
    base %= MOD;
    long long result = 1;
    while (exp > 0) {
        if (exp & 1) result = result * base % MOD;
        base = base * base % MOD;
        exp >>= 1;
    }
    return result;
}

int main() {
    long long n;
    cin >> n;
    long long cells = n * n;                     // up to 1e18: long long, never int
    long long c0 = cells;
    long long c180 = (cells + 1) / 2;            // pairs of cells, plus the centre when n is odd
    long long c90 = (cells + 3) / 4;             // 4-cycles, plus the centre when n is odd
    long long sum = (mod_pow(2, c0) + mod_pow(2, c180) + 2 * mod_pow(2, c90)) % MOD;
    cout << sum * mod_pow(4, MOD - 2) % MOD << '\n';
    return 0;
}
