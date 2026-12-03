// Problem: Multiplication of Big Integers
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/multiplication_of_big_integers
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/karatsuba-and-fast-multiplication/multiplicationofbigintegers/
// Limits: T <= 2e5 cases; |A|, |B| < 10^(2e6) (signed); total characters <= 4e6 + 2; 5 s.
// Limbs in base 10^4, least significant first (limb i = digits 4i..4i+3 from the right), as in
// templates/math/karatsuba.cpp; the product of limb arrays is a polynomial, then one carry pass.
// 5e5 limbs: the largest Karatsuba intermediate is below 8.4e17 < 9.2e18 (see the topic page).

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int KARATSUBA_CUTOFF = 32;  // measured crossover, see the topic page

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

const int BASE = 10000, BASE_DIGITS = 4;

// "-0012" -> sign -1, limbs {12}; zero -> empty limbs.
vector<long long> to_limbs(const string& s, int& sign) {
    size_t start = (s[0] == '-') ? 1 : 0;
    sign = start ? -1 : 1;
    vector<long long> limbs;
    for (int end = (int)s.size(); end > (int)start; end -= BASE_DIGITS) {
        int begin = max((int)start, end - BASE_DIGITS);
        long long v = 0;
        for (int i = begin; i < end; ++i) v = v * 10 + (s[i] - '0');
        limbs.push_back(v);
    }
    while (!limbs.empty() && limbs.back() == 0) limbs.pop_back();
    return limbs;
}

string to_string_signed(vector<long long> c, int sign) {
    long long carry = 0;
    for (size_t i = 0; i < c.size(); ++i) {  // carry: every limb back into [0, BASE)
        c[i] += carry;
        carry = c[i] / BASE;
        c[i] %= BASE;
    }
    while (carry > 0) {
        c.push_back(carry % BASE);
        carry /= BASE;
    }
    while (!c.empty() && c.back() == 0) c.pop_back();
    if (c.empty()) return "0";
    string out = sign < 0 ? "-" : "";
    out += to_string(c.back());
    for (int i = (int)c.size() - 2; i >= 0; --i) {
        string part = to_string(c[i]);
        out += string(BASE_DIGITS - part.size(), '0') + part;  // inner limbs keep leading zeros
    }
    return out;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int T;
    if (!(cin >> T)) return 0;
    string A, B, out;
    while (T--) {
        cin >> A >> B;
        int sa, sb;
        vector<long long> a = to_limbs(A, sa), b = to_limbs(B, sb);
        out += to_string_signed(multiply(a, b), sa * sb);
        out += '\n';
    }
    cout << out;
    return 0;
}
