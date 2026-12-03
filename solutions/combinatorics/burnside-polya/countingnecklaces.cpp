// Problem: Counting Necklaces
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2209
// Topic: Burnside's lemma over the rotation group C_n
// Idea: rotation by r has gcd(n, r) cycles of positions; a necklace fixed by it is constant on each cycle,
//       so fix(r) = m^gcd(n, r). The answer is the average (1/n) * sum over r of m^gcd(n, r) modulo 1e9+7.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/burnside-polya/countingnecklaces/

#include <iostream>
#include <numeric>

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

long long mod_inv(long long x) { return mod_pow(x % MOD, MOD - 2); }

long long count_necklaces(long long n, long long m) {   // templates/combinatorics/burnside-cyclic-necklaces.cpp
    long long sum = 0;
    for (long long r = 0; r < n; ++r) {
        sum += mod_pow(m, gcd(n, r));
        if (sum >= MOD) sum -= MOD;
    }
    return sum * mod_inv(n) % MOD;
}

int main() {
    long long n, m;
    cin >> n >> m;
    cout << count_necklaces(n, m) << '\n';
    return 0;
}
