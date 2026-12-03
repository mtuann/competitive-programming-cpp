// Template: FWHT xor / OR / AND convolution modulo 998244353
// Signal: c[k] = sum over i op j = k of a[i] * b[j], for arrays indexed by bitmasks, where op is xor, or, and.
// Assumes: 0-based vectors indexed by mask, bit 0 least significant. The transforms need length n = 2^k;
//          the convolution helpers pad both inputs with zeros to the next power of two themselves.
//          MOD is odd, so 1/2 exists and the inverse xor transform can divide by n (any odd modulus works,
//          prime or not); the OR / AND transforms never divide and work modulo anything.
// Exposes: fwht_xor(a, inverse), fwht_or(a, inverse), fwht_and(a, inverse) in place;
//          xor_convolution(a, b), or_convolution(a, b), and_convolution(a, b) that return c (length 2^k).
// Complexity: O(n log n) = O(k * 2^k) time, O(n) extra memory for each transform and convolution.
// Main trap: forgetting the 1/n factor in the inverse xor transform; the AND step adds the upper half into
//            the lower one (lo += hi), the OR step the lower half into the upper one (hi += lo).
// Demo input: none (a = 1 2 3 4, b = 4 3 2 1 are fixed in main).
// Demo output: three lines, xor / OR / AND: 20 22 28 30, then 4 17 20 59, then 59 20 17 4.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/fwht-subset-convolution/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/fwht-subset-convolution/bitwisexorconvolution/
#include <cassert>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

static constexpr int MOD = 998244353;

struct Mint {
    int value;

    Mint(long long v = 0) {
        v %= MOD;
        if (v < 0) v += MOD;
        value = static_cast<int>(v);
    }

    Mint& operator+=(const Mint& other) {
        value += other.value;
        if (value >= MOD) value -= MOD;
        return *this;
    }

    Mint& operator-=(const Mint& other) {
        value -= other.value;
        if (value < 0) value += MOD;
        return *this;
    }

    Mint& operator*=(const Mint& other) {
        value = static_cast<int>(1LL * value * other.value % MOD);
        return *this;
    }

    friend Mint operator+(Mint a, const Mint& b) { return a += b; }
    friend Mint operator-(Mint a, const Mint& b) { return a -= b; }
    friend Mint operator*(Mint a, const Mint& b) { return a *= b; }
};

// Pads a and b with zeros to one common length 2^k >= max(|a|, |b|, 1). Values below 2^k stay below 2^k
// under xor, or and and, so no product lands outside the padded range.
void pad_to_pow2(vector<Mint>& a, vector<Mint>& b) {
    size_t n = 1;
    while (n < a.size() || n < b.size()) n <<= 1;
    a.resize(n);
    b.resize(n);
}

// Walsh-Hadamard transform: a[u] becomes sum over s of (-1)^popcount(u & s) * a[s].
// The inverse is the same butterflies followed by a division by n.
void fwht_xor(vector<Mint>& a, bool inverse) {
    const int n = static_cast<int>(a.size());
    assert(n > 0 && (n & (n - 1)) == 0);
    for (int len = 1; len < n; len <<= 1) {               // len = 2^b: bit b is processed
        for (int start = 0; start < n; start += 2 * len) {
            for (int j = start; j < start + len; ++j) {
                Mint x = a[j], y = a[j + len];            // j has bit b = 0, j + len has it = 1
                a[j] = x + y;
                a[j + len] = x - y;
            }
        }
    }
    if (inverse) {
        Mint inv_n = 1, inv2 = Mint((MOD + 1) / 2);      // 1/2 mod an odd MOD
        for (int len = 1; len < n; len <<= 1) inv_n *= inv2;
        for (Mint& x : a) x *= inv_n;
    }
}

vector<Mint> xor_convolution(vector<Mint> a, vector<Mint> b) {
    pad_to_pow2(a, b);                                    // same length 2^k, zeros at the end
    fwht_xor(a, false);
    fwht_xor(b, false);
    for (size_t i = 0; i < a.size(); ++i) a[i] *= b[i];  // xor convolution = pointwise product
    fwht_xor(a, true);
    return a;
}

// OR transform (subset zeta): a[u] becomes the sum of a[s] over s subset of u. Same loops as fwht_xor,
// step (x, y) -> (x, x + y); the inverse (Mobius) is (x, y) -> (x, y - x). No division.
void fwht_or(vector<Mint>& a, bool inverse) {
    const int n = static_cast<int>(a.size());
    assert(n > 0 && (n & (n - 1)) == 0);
    for (int len = 1; len < n; len <<= 1)
        for (int start = 0; start < n; start += 2 * len)
            for (int j = start; j < start + len; ++j) {
                if (!inverse) a[j + len] += a[j];           // hi += lo: the submask without bit b
                else a[j + len] -= a[j];
            }
}

// AND transform (superset zeta): a[u] becomes the sum of a[s] over s superset of u. Step (x, y) -> (x + y, y);
// the inverse is (x, y) -> (x - y, y). No division.
void fwht_and(vector<Mint>& a, bool inverse) {
    const int n = static_cast<int>(a.size());
    assert(n > 0 && (n & (n - 1)) == 0);
    for (int len = 1; len < n; len <<= 1)
        for (int start = 0; start < n; start += 2 * len)
            for (int j = start; j < start + len; ++j) {
                if (!inverse) a[j] += a[j + len];           // lo += hi: the superset with bit b
                else a[j] -= a[j + len];
            }
}

vector<Mint> or_convolution(vector<Mint> a, vector<Mint> b) {
    pad_to_pow2(a, b);
    fwht_or(a, false);
    fwht_or(b, false);
    for (size_t i = 0; i < a.size(); ++i) a[i] *= b[i];
    fwht_or(a, true);
    return a;
}

vector<Mint> and_convolution(vector<Mint> a, vector<Mint> b) {
    pad_to_pow2(a, b);
    fwht_and(a, false);
    fwht_and(b, false);
    for (size_t i = 0; i < a.size(); ++i) a[i] *= b[i];
    fwht_and(a, true);
    return a;
}

int main() {
    vector<Mint> a = {1, 2, 3, 4};
    vector<Mint> b = {4, 3, 2, 1};
    for (const vector<Mint>& c : {xor_convolution(a, b), or_convolution(a, b), and_convolution(a, b)}) {
        for (size_t i = 0; i < c.size(); ++i) {
            if (i) cout << ' ';
            cout << c[i].value;
        }
        cout << '\n';
    }
    return 0;
}
