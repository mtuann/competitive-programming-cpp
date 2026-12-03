// Template: Dirichlet prefix sums by quotient blocks (harmonic lemma)
// Signal: one prefix sum of an arithmetic function opens into a divisor-side sum weighted by floor(n / d).
// Assumes: arguments are values, not array indices; d runs over 1 <= d <= n; n >= 0 fits in a signed 64-bit
//          integer (tested up to 10^12), 1 <= mod <= 2 * 10^9, and products use __int128.
// Exposes: norm_mod(x, mod), sum_1_to_n_mod(n, mod), sum_range_mod(l, r, mod), quotient_blocks(n),
//          divisor_sum_prefix(n, mod) = sum_{k <= n} sigma(k), divisor_count_prefix(n) = sum_{k <= n} d(k).
// Complexity: O(sqrt(n)) blocks, O(1) arithmetic each; O(sqrt(n)) memory only for quotient_blocks.
// Main trap: taking the block end as anything but r = n / (n / l), and 64-bit overflow in the block sum.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/dirichlet-prefix-sums/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/dirichlet-prefix-sums/sumofdivisors/

#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

long long norm_mod(long long x, long long mod) {
    x %= mod;
    if (x < 0) {
        x += mod;
    }
    return x;
}

// 1 + 2 + ... + n modulo mod, exact for n <= 10^18 (one factor is halved before multiplying).
long long sum_1_to_n_mod(long long n, long long mod) {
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
    return static_cast<long long>((a % mod) * (b % mod) % mod);
}

// l + (l + 1) + ... + r modulo mod (0 when the range is empty).
long long sum_range_mod(long long l, long long r, long long mod) {
    if (l > r) {
        return 0;
    }
    return norm_mod(sum_1_to_n_mod(r, mod) - sum_1_to_n_mod(l - 1, mod), mod);
}

struct QuotientBlock {
    long long l;  // first d of the block
    long long r;  // last d with the same quotient
    long long q;  // the common value floor(n / d)
};

// The O(sqrt(n)) maximal blocks of equal floor(n / d), in increasing d.
vector<QuotientBlock> quotient_blocks(long long n) {
    vector<QuotientBlock> blocks;
    for (long long l = 1; l <= n;) {
        long long q = n / l;
        long long r = n / q;
        blocks.push_back({l, r, q});
        l = r + 1;
    }
    return blocks;
}

// sum_{k <= n} sigma(k) = sum_{d <= n} d * floor(n / d), modulo mod.
long long divisor_sum_prefix(long long n, long long mod) {
    long long answer = 0;
    for (long long l = 1; l <= n;) {
        long long q = n / l;
        long long r = n / q;
        long long block = sum_range_mod(l, r, mod);
        answer = static_cast<long long>((answer + static_cast<__int128>(q % mod) * block) % mod);
        l = r + 1;
    }
    return answer;
}

// sum_{k <= n} d(k) = sum_{d <= n} floor(n / d), by the hyperbola method: exact, no modulus.
// For n <= 10^12 the answer is about 2.8 * 10^13, well inside a signed 64-bit integer.
long long divisor_count_prefix(long long n) {
    if (n <= 0) {
        return 0;
    }
    long long s = 0;
    while ((s + 1) * (s + 1) <= n) {
        ++s;
    }
    long long total = 0;
    for (long long d = 1; d <= s; ++d) {
        total += n / d;
    }
    return 2 * total - s * s;
}

int main() {
    const long long MOD = 1000000007LL;
    for (long long n : {1LL, 4LL, 5LL, 20LL, 1000000000000LL}) {
        cout << n << ' ' << divisor_sum_prefix(n, MOD) << ' ' << divisor_count_prefix(n) << '\n';
    }
    return 0;
}
