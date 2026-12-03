// Template: Discrete log via baby-step giant-step (BSGS), with the gcd reduction for any modulus
// Signal: the unknown is the exponent: the least x >= 0 with a^x = b (mod m), or "no solution".
// Assumes: m >= 1 and sqrt(m) residues fit in a hash table (m up to about 10^12; products use __int128);
//          a and b may be any integers (reduced mod m first); 0^0 = 1, so b = 1 gives x = 0 for every a.
// Exposes: pow_mod(a, e, mod), mod_inverse(a, mod) (-1 when gcd != 1), bsgs_coprime(a, b, mod) for
//          gcd(a, mod) = 1, and discrete_log(a, b, mod) -> optional<long long> (nullopt = no solution).
// Complexity: O(sqrt(m)) time and memory per call, plus O(log^2 m) for the gcd reduction.
// Main trap: calling the coprime BSGS when gcd(a, m) > 1 (no inverse), and losing minimality by
//            storing the last instead of the first q for a repeated baby-step value.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/bsgs-discrete-log/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/bsgs-discrete-log/discretelogarithmmod/

#include <cmath>
#include <cstdint>
#include <iostream>
#include <numeric>
#include <optional>
#include <tuple>
#include <unordered_map>

using namespace std;

long long norm_mod(long long x, long long mod) {
    x %= mod;
    if (x < 0) {
        x += mod;
    }
    return x;
}

long long mul_mod(long long a, long long b, long long mod) {
    return static_cast<long long>((static_cast<__int128>(a) * b) % mod);
}

long long pow_mod(long long a, long long e, long long mod) {
    long long result = 1 % mod;
    a = norm_mod(a, mod);
    while (e > 0) {
        if (e & 1LL) {
            result = mul_mod(result, a, mod);
        }
        a = mul_mod(a, a, mod);
        e >>= 1LL;
    }
    return result;
}

long long ext_gcd(long long a, long long b, long long& x, long long& y) {
    if (b == 0) {
        x = (a >= 0 ? 1 : -1);
        y = 0;
        return a >= 0 ? a : -a;
    }
    long long x1 = 0, y1 = 0;
    long long g = ext_gcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - (a / b) * y1;
    return g;
}

long long mod_inverse(long long a, long long mod) {
    long long x = 0, y = 0;
    long long g = ext_gcd(a, mod, x, y);
    if (g != 1) {
        return -1;
    }
    return norm_mod(x, mod);
}

optional<long long> bsgs_coprime(long long a, long long b, long long mod) {
    a = norm_mod(a, mod);
    b = norm_mod(b, mod);

    if (mod == 1) {
        return 0;
    }
    if (b == 1 % mod) {
        return 0;
    }

    long long n = static_cast<long long>(sqrt(static_cast<long double>(mod)) + 1);
    unordered_map<long long, long long> baby;
    baby.reserve(static_cast<size_t>(n * 2 + 3));

    long long cur = 1 % mod;
    for (long long q = 0; q <= n; ++q) {
        if (!baby.count(cur)) {
            baby[cur] = q;
        }
        cur = mul_mod(cur, a, mod);
    }

    long long inv_a = mod_inverse(a, mod);
    if (inv_a == -1) {
        return nullopt;
    }
    long long factor = pow_mod(inv_a, n, mod);

    optional<long long> answer;
    cur = b;
    for (long long p = 0; p <= n; ++p) {
        auto it = baby.find(cur);
        if (it != baby.end()) {
            long long candidate = p * n + it->second;
            if (pow_mod(a, candidate, mod) == b) {
                if (!answer || candidate < *answer) {
                    answer = candidate;
                }
            }
        }
        cur = mul_mod(cur, factor, mod);
    }
    return answer;
}

optional<long long> discrete_log(long long a, long long b, long long mod) {
    if (mod == 1) {
        return 0;
    }

    a = norm_mod(a, mod);
    b = norm_mod(b, mod);

    if (b == 1 % mod) {
        return 0;
    }
    if (a == 0) {
        if (b == 0) {
            return 1;
        }
        return nullopt;
    }

    long long add = 0;
    long long k = 1 % mod;

    while (true) {
        long long g = gcd(a, mod);
        if (g == 1) {
            break;
        }
        if (b == k) {
            return add;
        }
        if (b % g != 0) {
            return nullopt;
        }
        b /= g;
        mod /= g;
        ++add;
        k = mul_mod(k, a / g, mod);
        if (mod == 1) {
            return add;
        }
    }

    long long inv_k = mod_inverse(k, mod);
    if (inv_k == -1) {
        return nullopt;
    }
    long long target = mul_mod(b, inv_k, mod);
    auto rest = bsgs_coprime(a, target, mod);
    if (!rest) {
        return nullopt;
    }
    return add + *rest;
}

int main() {
    for (const auto [a, b, mod] : {tuple<long long, long long, long long>{2, 3, 5},
                                   tuple<long long, long long, long long>{4, 2, 14},
                                   tuple<long long, long long, long long>{2, 3, 7}}) {
        auto ans = discrete_log(a, b, mod);
        cout << (ans ? *ans : -1) << '\n';
    }
    return 0;
}
