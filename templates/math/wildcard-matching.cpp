// Template: pattern matching with wildcards by three convolutions (Clifford-Clifford trick)
// Signal: find every position where pattern p matches text t when '?' (in either string) matches
//   any character; Hamming-style "does the window fit" questions over a large alphabet.
// Assumes: 0-based std::string positions; the answer lists every i in [0, |t| - |p|] with
//   t[i + j] == p[j] or one of them == WILD for all j; 1 <= |p|; |t| + |p| - 1 <= 2^23.
//   Monte Carlo: letters get random values modulo 998244353, so a wrong position is reported with
//   probability at most 4 / 998244353 per position (Schwartz-Zippel); correct positions are never missed.
// Exposes: wildcard_match(t, p, wild = '?') -> vector<int> of 0-based starting positions.
// Complexity: O((|t| + |p|) log(|t| + |p|)) time: 6 forward NTTs and 1 inverse NTT; O(|t| + |p|) memory.
// Main trap: using letter values 1..26 with a modulus: then a sum of nonzero terms can be a multiple
//   of the modulus; and forgetting to reverse the pattern (correlation, not convolution).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/fft-ntt/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/fft-ntt/fuzzysearch/

#include <chrono>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

static constexpr int MOD = 998244353;

static long long mod_pow(long long a, long long e) {
    long long r = 1;
    for (a %= MOD; e > 0; e >>= 1, a = a * a % MOD)
        if (e & 1) r = r * a % MOD;
    return r;
}

static void ntt(vector<long long>& a, bool invert) {  // same transform as ntt.cpp
    int n = static_cast<int>(a.size());
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    vector<long long> w(n / 2 + 1, 1);  // w[j] = wlen^j in the current stage
    for (int len = 2; len <= n; len <<= 1) {
        long long wlen = mod_pow(3, (MOD - 1) / len);
        if (invert) wlen = mod_pow(wlen, MOD - 2);
        for (int j = 1; j < len / 2; ++j) w[j] = w[j - 1] * wlen % MOD;
        for (int i = 0; i < n; i += len) {
            for (int j = 0; j < len / 2; ++j) {
                long long u = a[i + j], v = a[i + j + len / 2] * w[j] % MOD;
                a[i + j] = u + v < MOD ? u + v : u + v - MOD;
                a[i + j + len / 2] = u - v >= 0 ? u - v : u - v + MOD;
            }
        }
    }
    if (invert) {
        long long inv_n = mod_pow(n, MOD - 2);
        for (long long& x : a) x = x * inv_n % MOD;
    }
}

vector<int> wildcard_match(const string& t, const string& p, char wild = '?') {
    int n = static_cast<int>(t.size()), m = static_cast<int>(p.size());
    if (m > n) return {};
    static mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    vector<long long> val(256);
    for (auto& v : val) v = 1 + static_cast<long long>(rng() % (MOD - 1));  // random nonzero letter values
    val[static_cast<unsigned char>(wild)] = 0;

    int size = 1;
    while (size < n + m - 1) size <<= 1;
    // S_i = sum_j p_j t_{i+j} (p_j - t_{i+j})^2 = sum p^3 t - 2 sum p^2 t^2 + sum p t^3,
    // with the pattern reversed so that the sum over j becomes coefficient i + m - 1 of a product.
    vector<vector<long long>> T(3, vector<long long>(size)), P(3, vector<long long>(size));
    for (int i = 0; i < n; ++i) {
        long long x = val[static_cast<unsigned char>(t[i])];
        T[0][i] = x, T[1][i] = x * x % MOD, T[2][i] = x * x % MOD * x % MOD;
    }
    for (int j = 0; j < m; ++j) {
        long long y = val[static_cast<unsigned char>(p[m - 1 - j])];
        P[0][j] = y, P[1][j] = y * y % MOD, P[2][j] = y * y % MOD * y % MOD;
    }
    for (int k = 0; k < 3; ++k) ntt(T[k], false), ntt(P[k], false);
    vector<long long> S(size);
    for (int i = 0; i < size; ++i)  // t * p^3  -  2 t^2 * p^2  +  t^3 * p
        S[i] = (T[0][i] * P[2][i] % MOD + (MOD - 2) * (T[1][i] * P[1][i] % MOD) + T[2][i] * P[0][i]) % MOD;
    ntt(S, true);

    vector<int> pos;
    for (int i = 0; i + m <= n; ++i)
        if (S[i + m - 1] == 0) pos.push_back(i);
    return pos;
}

int main() {
    for (int i : wildcard_match("abcab?ab", "a?b")) cout << i << ' ';  // 3 5
    cout << '\n';
    return 0;
}
