// Template: signed arbitrary-precision integers in base 10^9 (add, subtract, compare, schoolbook multiply,
//           multiply and divide by a small int, read and print)
// Signal: exact integers longer than 18-38 digits with no modulus: "print A + B", "print n!", "A, B have up to
//         10^5 digits", a Catalan or Fibonacci number with thousands of digits, "do not reduce modulo anything".
// Assumes: limbs are 0-based, least significant first: value = sum mag[i] * BASE^i, 0 <= mag[i] < BASE; no zero
//          limb at the end, zero is the empty vector and is never negative. Strings are decimal, optional '-'
//          or '+', leading zeros allowed ("-0" reads as 0). Small factors and divisors: 1 <= |m| < 2^31.
// Exposes: Limbs helpers trim, cmp_abs, add_abs, sub_abs (needs |a| >= |b|), mul_abs (schoolbook),
//          mul_small, divmod_small (a := a / m, returns a mod m);
//          struct BigInt { neg, mag } with BigInt(long long), BigInt(string), str(), unary -, + - *,
//          compare (cmp, <, ==), divmod(a, m) truncating toward zero like C++ ('q, r' with r of the sign of a).
// Complexity: add / subtract / compare / small multiply / small divide O(n) limbs; multiply O(n * m) limbs;
//             reading and printing O(digits); memory O(n) limbs (4 bytes per 9 digits).
// Main trap: printing an inner limb without its leading zeros (use %09d); signed zero ("-0"); in mul_abs
//            every intermediate cur = c[i+j] + a[i]*b[j] + carry is at most BASE^2 - 1 < 2^63 only because
//            the carry is pushed at once (accumulating column sums first overflows `long long` after 9 products, unsigned after 18).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/big-integer/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/big-integer/additionofbigintegers/

#include <algorithm>
#include <cstdio>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

using Limbs = vector<int>;
const int BASE = 1000000000;  // 10^9: one limb holds 9 decimal digits
const int WIDTH = 9;          // decimal digits per limb (printing pads inner limbs to this width)

void trim(Limbs& a) {  // drop zero limbs at the top, so zero is the empty vector
    while (!a.empty() && a.back() == 0) a.pop_back();
}

int cmp_abs(const Limbs& a, const Limbs& b) {  // -1, 0, 1 for |a| <, ==, > |b|
    if (a.size() != b.size()) return a.size() < b.size() ? -1 : 1;
    for (int i = (int)a.size() - 1; i >= 0; --i)
        if (a[i] != b[i]) return a[i] < b[i] ? -1 : 1;
    return 0;
}

Limbs add_abs(const Limbs& a, const Limbs& b) {
    Limbs c;
    int carry = 0;
    for (size_t i = 0; i < max(a.size(), b.size()) || carry; ++i) {
        int s = carry + (i < a.size() ? a[i] : 0) + (i < b.size() ? b[i] : 0);  // <= 2 BASE - 1 < 2^31
        carry = s >= BASE;
        c.push_back(carry ? s - BASE : s);
    }
    return c;
}

Limbs sub_abs(const Limbs& a, const Limbs& b) {  // |a| - |b|, needs |a| >= |b|
    Limbs c(a.size());
    int borrow = 0;
    for (size_t i = 0; i < a.size(); ++i) {
        int s = a[i] - borrow - (i < b.size() ? b[i] : 0);  // >= -BASE
        borrow = s < 0;
        c[i] = borrow ? s + BASE : s;
    }
    trim(c);
    return c;
}

Limbs mul_abs(const Limbs& a, const Limbs& b) {  // schoolbook, O(|a| * |b|)
    if (a.empty() || b.empty()) return {};
    Limbs c(a.size() + b.size(), 0);
    for (size_t i = 0; i < a.size(); ++i) {
        long long carry = 0;
        for (size_t j = 0; j < b.size() || carry; ++j) {
            long long cur = c[i + j] + carry + (j < b.size() ? (long long)a[i] * b[j] : 0);  // <= BASE^2 - 1
            c[i + j] = int(cur % BASE);
            carry = cur / BASE;
        }
    }
    trim(c);
    return c;
}

long long divmod_small(Limbs& a, long long m) {  // a := floor(a / m), returns a mod m; 1 <= m < 2^31
    long long rem = 0;
    for (int i = (int)a.size() - 1; i >= 0; --i) {
        long long cur = a[i] + rem * BASE;  // < m * BASE < 2^31 * 10^9 < 2^63
        a[i] = int(cur / m);
        rem = cur % m;
    }
    trim(a);
    return rem;
}

Limbs mul_small(const Limbs& a, long long m) {  // a * m for 0 <= m < 2^31
    Limbs c;
    long long carry = 0;
    for (size_t i = 0; i < a.size() || carry; ++i) {
        long long cur = carry + (i < a.size() ? a[i] * m : 0);  // < BASE * m + m < 2^63
        c.push_back(int(cur % BASE));
        carry = cur / BASE;
    }
    trim(c);
    return c;
}

struct BigInt {
    bool neg = false;  // sign; never true for zero
    Limbs mag;         // |value|, least significant limb first

    BigInt() {}
    BigInt(long long v) {
        neg = v < 0;
        unsigned long long u = neg ? 0ULL - (unsigned long long)v : (unsigned long long)v;  // safe for LLONG_MIN
        for (; u > 0; u /= BASE) mag.push_back(int(u % BASE));
    }
    explicit BigInt(const string& s) {
        int start = (!s.empty() && (s[0] == '-' || s[0] == '+')) ? 1 : 0;
        for (int end = (int)s.size(); end > start; end -= WIDTH) {  // 9 digits per limb, from the right
            int begin = max(start, end - WIDTH), limb = 0;
            for (int k = begin; k < end; ++k) limb = limb * 10 + (s[k] - '0');
            mag.push_back(limb);
        }
        trim(mag);  // leading zeros of the string
        neg = !mag.empty() && s[0] == '-';  // "-0" is zero, not negative
    }
    string str() const {
        if (mag.empty()) return "0";
        string s = neg ? "-" : "";
        s += to_string(mag.back());  // the top limb without padding
        char buf[16];
        for (int i = (int)mag.size() - 2; i >= 0; --i) {
            snprintf(buf, sizeof buf, "%09d", mag[i]);  // inner limbs keep their leading zeros
            s += buf;
        }
        return s;
    }
};

BigInt make_big(bool neg, Limbs mag) {  // normalizes the sign of zero
    BigInt r;
    r.mag = std::move(mag);
    r.neg = neg && !r.mag.empty();
    return r;
}

BigInt operator-(const BigInt& a) { return make_big(!a.neg, a.mag); }

BigInt operator+(const BigInt& a, const BigInt& b) {
    if (a.neg == b.neg) return make_big(a.neg, add_abs(a.mag, b.mag));
    if (cmp_abs(a.mag, b.mag) >= 0) return make_big(a.neg, sub_abs(a.mag, b.mag));  // sign of the larger
    return make_big(b.neg, sub_abs(b.mag, a.mag));
}

BigInt operator-(const BigInt& a, const BigInt& b) { return a + (-b); }

BigInt operator*(const BigInt& a, const BigInt& b) { return make_big(a.neg != b.neg, mul_abs(a.mag, b.mag)); }

int cmp(const BigInt& a, const BigInt& b) {  // -1, 0, 1
    if (a.neg != b.neg) return a.neg ? -1 : 1;
    int c = cmp_abs(a.mag, b.mag);
    return a.neg ? -c : c;
}
bool operator<(const BigInt& a, const BigInt& b) { return cmp(a, b) < 0; }
bool operator==(const BigInt& a, const BigInt& b) { return cmp(a, b) == 0; }

// q = a / m truncated toward zero, r = a - q m (sign of a), like C++ for built-in ints; 1 <= |m| < 2^31
pair<BigInt, long long> divmod(const BigInt& a, long long m) {
    Limbs q = a.mag;
    long long r = divmod_small(q, m < 0 ? -m : m);
    return {make_big(a.neg != (m < 0), q), a.neg ? -r : r};
}

int main() {
    // the worked example of the topic page uses base 100; here the same numbers in base 10^9
    BigInt a(string("9876543")), b(string("345678"));
    cout << (a + b).str() << '\n';                  // 10222221
    cout << (a - b).str() << '\n';                  // 9530865
    cout << (b - a).str() << '\n';                  // -9530865
    cout << (a * b).str() << '\n';                  // 3414103631154
    auto [q, r] = divmod(a, 7);
    cout << q.str() << ' ' << r << '\n';            // 1410934 5
    BigInt f(1);
    for (int i = 2; i <= 25; ++i) f.mag = mul_small(f.mag, i);
    cout << f.str() << '\n';                        // 25! = 15511210043330985984000000
    return 0;
}
