// Problem: Sum of Divisors
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1082
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/dirichlet-prefix-sums/sumofdivisors/
// Idea: sigma = 1 * id, so sum_{k <= n} sigma(k) = sum_{d <= n} d * floor(n / d); group the equal
// quotients into O(sqrt(n)) blocks and add q * (l + ... + r) for each block.

#include <cstdint>
#include <iostream>

using namespace std;

const long long MOD = 1000000007LL;

// 1 + 2 + ... + n modulo MOD (one factor is halved before the multiplication, so nothing overflows).
long long sum_1_to_n_mod(long long n) {
    if (n <= 0) {
        return 0;
    }
    __int128 a = n;
    __int128 b = n + 1;
    if (a % 2 == 0) {
        a /= 2;
    } else {
        b /= 2;
    }
    return static_cast<long long>((a % MOD) * (b % MOD) % MOD);
}

long long sum_range_mod(long long l, long long r) {
    if (l > r) {
        return 0;
    }
    long long value = sum_1_to_n_mod(r) - sum_1_to_n_mod(l - 1);
    return (value % MOD + MOD) % MOD;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    cin >> n;

    long long answer = 0;
    for (long long l = 1; l <= n;) {
        long long q = n / l;
        long long r = n / q;
        answer = static_cast<long long>((answer + static_cast<__int128>(q % MOD) * sum_range_mod(l, r)) % MOD);
        l = r + 1;
    }

    cout << answer << '\n';
    return 0;
}
