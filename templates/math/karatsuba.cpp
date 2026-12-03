// Template: Karatsuba polynomial multiplication (three half-size products instead of four)
// Signal: multiply two long coefficient arrays (or big integers as limb arrays) exactly, sizes in the
//   thousands to about 5e5, when O(n^2) is too slow and no NTT-friendly modulus is given.
// Assumes: 0-based coefficient vectors, a[i] = coefficient of x^i (for a big integer: limb i, least
//   significant first); the result has size |a| + |b| - 1 (empty if either is empty); no carry is done here.
//   Every intermediate value must fit in long long: with coefficients in [0, B) and padded length N,
//   the largest intermediate is below N * N / base * B * B (base = leaf size, see the topic page).
// Exposes: karatsuba(a, b) (pads to base * 2^k, one shared buffer), multiply(a, b) (adds the schoolbook
//   cutoff for short inputs and the chunking of unbalanced sizes), schoolbook(a, b).
// Complexity: O(n^log2(3)) = O(n^1.585) time, O(n) memory: result 2N + buffer < 4N cells, recursion
//   depth log2(N / base).
// Main trap: forgetting to subtract z0 and z2 from the middle product, or adding the middle term
//   at offset n instead of n / 2.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/karatsuba-and-fast-multiplication/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/karatsuba-and-fast-multiplication/multiplicationofbigintegers/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int KARATSUBA_CUTOFF = 32;  // measured crossover (topic page); the visualizer and the test also use 1

vector<long long> schoolbook(const vector<long long>& a, const vector<long long>& b) {
    if (a.empty() || b.empty()) return {};
    vector<long long> c(a.size() + b.size() - 1, 0);
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t j = 0; j < b.size(); ++j) c[i + j] += a[i] * b[j];
    return c;
}

// res[0..2n) = a[0..n) * b[0..n). n = base * 2^k with base <= KARATSUBA_CUTOFF; buf has 4n free cells.
void kara_rec(const long long* a, const long long* b, int n, long long* res, long long* buf) {
    if (n <= KARATSUBA_CUTOFF) {
        fill(res, res + 2 * n, 0);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) res[i + j] += a[i] * b[j];
        return;
    }
    int h = n / 2;
    long long *as = buf, *bs = buf + h, *mid = buf + n, *next = buf + 2 * n;
    kara_rec(a, b, h, res, next);              // z0 = a0 * b0 -> res[0..n)
    kara_rec(a + h, b + h, h, res + n, next);  // z2 = a1 * b1 -> res[n..2n)
    for (int i = 0; i < h; ++i) {
        as[i] = a[i] + a[i + h];
        bs[i] = b[i] + b[i + h];
    }
    kara_rec(as, bs, h, mid, next);            // (a0 + a1)(b0 + b1) -> mid[0..n)
    for (int i = 0; i < n; ++i) mid[i] -= res[i] + res[n + i];  // z1 = mid - z0 - z2
    for (int i = 0; i < n; ++i) res[h + i] += mid[i];           // add z1 * x^h
}

vector<long long> karatsuba(vector<long long> a, vector<long long> b) {
    if (a.empty() || b.empty()) return {};
    int len = (int)max(a.size(), b.size()), k = 0;
    while (((len + (1 << k) - 1) >> k) > KARATSUBA_CUTOFF) ++k;
    int n = ((len + (1 << k) - 1) >> k) << k;  // base * 2^k >= len
    size_t need = a.size() + b.size() - 1;
    a.resize(n, 0);
    b.resize(n, 0);
    vector<long long> res(2 * n), buf(4 * n);
    kara_rec(a.data(), b.data(), n, res.data(), buf.data());
    res.resize(need);
    return res;
}

vector<long long> multiply(const vector<long long>& a, const vector<long long>& b) {
    if (a.empty() || b.empty()) return {};
    if (a.size() < b.size()) return multiply(b, a);
    if (b.size() <= (size_t)KARATSUBA_CUTOFF) return schoolbook(a, b);
    vector<long long> c(a.size() + b.size() - 1, 0);
    for (size_t s = 0; s < a.size(); s += b.size()) {  // unbalanced: chunks of |b|
        vector<long long> part(a.begin() + s, a.begin() + min(a.size(), s + b.size()));
        vector<long long> p = karatsuba(part, b);
        for (size_t i = 0; i < p.size(); ++i) c[s + i] += p[i];
    }
    return c;
}

int main() {
    // (1 + 2x + 3x^2)(4 + 5x) = 4 + 13x + 22x^2 + 15x^3
    vector<long long> c = multiply({1, 2, 3}, {4, 5});
    for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 < c.size() ? ' ' : '\n');
    return 0;
}
