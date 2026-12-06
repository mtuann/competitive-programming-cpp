// Problem: Multiplication of Big Integers
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/multiplication_of_big_integers
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/karatsuba-and-fast-multiplication/multiplicationofbigintegers/
// Limits: T <= 2e5 cases; |A|, |B| < 10^(2e6) (signed); total characters <= 4e6 + 2; 5 s.
// Route: NTT modulo 998244353 on decimal digits (the O(n log n) alternative to Karatsuba).
// One digit per coefficient, least significant first. A coefficient of the product is a sum of at most
// 2e6 products 9 * 9, so it is at most 1.62e8 < 998244353: the modular convolution is the exact one.
// The product has at most 4e6 digits, so one transform length 2^22 = 4194304 suffices.
// Small or very unbalanced cases (n * m <= 2e7) use the schoolbook product instead.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

static constexpr unsigned MOD = 998244353;

static unsigned mod_pow(unsigned long long a, unsigned long long e) {
    unsigned long long r = 1;
    for (a %= MOD; e > 0; e >>= 1, a = a * a % MOD)
        if (e & 1) r = r * a % MOD;
    return (unsigned)r;
}

static void ntt(vector<unsigned>& a, bool invert) {
    int n = (int)a.size();
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    vector<unsigned> w(n / 2 + 1);
    for (int len = 2; len <= n; len <<= 1) {
        unsigned wl = mod_pow(3, (MOD - 1) / len);
        if (invert) wl = mod_pow(wl, MOD - 2);
        int half = len / 2;
        w[0] = 1;
        for (int j = 1; j < half; ++j) w[j] = (unsigned)((unsigned long long)w[j - 1] * wl % MOD);
        for (int i = 0; i < n; i += len)
            for (int j = 0; j < half; ++j) {
                unsigned u = a[i + j];
                unsigned v = (unsigned)((unsigned long long)a[i + j + half] * w[j] % MOD);
                a[i + j] = u + v >= MOD ? u + v - MOD : u + v;
                a[i + j + half] = u >= v ? u - v : u + MOD - v;
            }
    }
    if (invert) {
        unsigned long long inv_n = mod_pow(n, MOD - 2);
        for (unsigned& x : a) x = (unsigned)(x * inv_n % MOD);
    }
}

// digits least significant first; returns the coefficient array (before carrying), exact
static vector<unsigned long long> multiply(const vector<unsigned>& a, const vector<unsigned>& b) {
    size_t need = a.size() + b.size() - 1;
    vector<unsigned long long> c(need, 0);
    if ((unsigned long long)a.size() * b.size() <= 20000000ULL) {
        for (size_t i = 0; i < a.size(); ++i)
            if (a[i])
                for (size_t j = 0; j < b.size(); ++j) c[i + j] += (unsigned long long)a[i] * b[j];
        return c;
    }
    size_t size = 1;
    while (size < need) size <<= 1;
    vector<unsigned> fa(a), fb(b);
    fa.resize(size, 0);
    fb.resize(size, 0);
    ntt(fa, false);
    ntt(fb, false);
    for (size_t i = 0; i < size; ++i) fa[i] = (unsigned)((unsigned long long)fa[i] * fb[i] % MOD);
    ntt(fa, true);
    for (size_t i = 0; i < need; ++i) c[i] = fa[i];
    return c;
}

static bool parse(const string& s, vector<unsigned>& digits) {  // returns true when negative
    bool neg = !s.empty() && s[0] == '-';
    size_t start = neg ? 1 : 0;
    digits.clear();
    for (size_t i = s.size(); i > start; --i) digits.push_back((unsigned)(s[i - 1] - '0'));
    while (digits.size() > 1 && digits.back() == 0) digits.pop_back();
    return neg;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    string sa, sb, out;
    vector<unsigned> a, b;
    while (t--) {
        cin >> sa >> sb;
        bool neg = parse(sa, a) != parse(sb, b);
        vector<unsigned long long> c = multiply(a, b);
        string digits;  // least significant first, with the carry
        unsigned long long carry = 0;
        for (size_t i = 0; i < c.size() || carry; ++i) {
            unsigned long long v = carry + (i < c.size() ? c[i] : 0);
            digits.push_back(char('0' + v % 10));
            carry = v / 10;
        }
        while (digits.size() > 1 && digits.back() == '0') digits.pop_back();
        if (neg && !(digits.size() == 1 && digits[0] == '0')) out.push_back('-');
        out.append(digits.rbegin(), digits.rend());
        out.push_back('\n');
    }
    cout << out;
    return 0;
}
