// Template: FFT convolution (complex double, rounded to integers)
// Signal: integer convolution or pair counting WITHOUT a modulus, when every coefficient of the
//   result is a moderate exact integer (counts of pair sums, polynomial products of small numbers).
// Assumes: coefficient vectors are 0-based (a[i] is the coefficient of x^i), both non-empty;
//   the result is exact after rounding while every |c_k| stays below about 10^14 for lengths
//   up to 2^20 (fft.test.cpp checks 4.7e13 at length 2^20 and 1.0e14 at length 2^19 exactly).
//   Above that, or when the answer is wanted modulo a prime, use ntt.cpp.
// Exposes: fft(a, invert) on a power-of-two length, convolution(a, b) -> vector<long long>.
// Complexity: O(N log N) time with N = the smallest power of two >= |a| + |b| - 1;
//   O(N) memory (three complex arrays of N entries, 16 bytes each).
// Main trap: computing the twiddles by repeated multiplication w *= wlen: the error then grows
//   with the length (an error of 1.9 at length 2^19 with coefficients near 2.6e11). Every root
//   here is computed from its own angle.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/fft-ntt/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/fft-ntt/post2/

#include <cmath>
#include <complex>
#include <iostream>
#include <vector>

using namespace std;

using cd = complex<double>;
const double PI = acos(-1.0);

void fft(vector<cd>& a, bool invert) {
    int n = static_cast<int>(a.size());
    for (int i = 1, j = 0; i < n; ++i) {  // bit-reversal permutation
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    vector<cd> root(max(1, n / 2));  // root[k] = e^(2 pi i k / n), each computed directly
    for (int k = 0; k < n / 2; ++k) root[k] = polar(1.0, 2 * PI * k / n);

    for (int len = 2; len <= n; len <<= 1) {
        int step = n / len;  // root[j * step] = e^(2 pi i j / len)
        for (int i = 0; i < n; i += len) {
            for (int j = 0; j < len / 2; ++j) {
                cd w = invert ? conj(root[j * step]) : root[j * step];
                cd u = a[i + j];
                cd v = a[i + j + len / 2] * w;
                a[i + j] = u + v;
                a[i + j + len / 2] = u - v;
            }
        }
    }
    if (invert)
        for (cd& x : a) x /= n;
}

vector<long long> convolution(const vector<long long>& a, const vector<long long>& b) {
    int result_size = static_cast<int>(a.size() + b.size()) - 1;
    int n = 1;
    while (n < result_size) n <<= 1;
    vector<cd> fa(a.begin(), a.end()), fb(b.begin(), b.end());
    fa.resize(n);
    fb.resize(n);

    fft(fa, false);
    fft(fb, false);
    for (int i = 0; i < n; ++i) fa[i] *= fb[i];
    fft(fa, true);

    vector<long long> result(result_size);
    for (int i = 0; i < result_size; ++i) result[i] = llround(fa[i].real());
    return result;
}

int main() {
    vector<long long> c = convolution({1, 2, 3}, {4, 5});  // (1 + 2x + 3x^2)(4 + 5x)
    for (long long x : c) cout << x << ' ';                 // 4 13 22 15
    cout << '\n';
    return 0;
}
