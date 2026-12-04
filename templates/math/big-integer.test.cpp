// Stress test for big-integer.cpp, with no outside big-number library:
//  1. values that fit in __int128 (|x| < 10^36 for + and -, |a|, |b| < 10^18 for *, any a for divmod)
//     against built-in arithmetic, printed by an independent __int128 printer;
//  2. identities on random big values (up to 40 limbs, with long runs of 0 and BASE - 1 limbs):
//     (a + b)(a - b) = a^2 - b^2, (a + b) - b = a, a (b + c) = ab + ac, q m + r = a, mul_small = mul_abs,
//     the string round trip and the order of cmp against the sign of a - b;
//  3. carry and borrow chains at the limb boundaries and the all-(BASE - 1) product (UBSan checks that
//     cur in mul_abs never overflows), parsing of signs, "-0" and leading zeros.
#define main template_demo_main
#include "big-integer.cpp"
#undef main

#include <cassert>
#include <random>

using i128 = __int128;

string str128(i128 v) {  // independent printer
    if (v == 0) return "0";
    bool n = v < 0;
    unsigned __int128 u = n ? (unsigned __int128)0 - (unsigned __int128)v : (unsigned __int128)v;
    string s;
    while (u > 0) s += char('0' + int(u % 10)), u /= 10;
    if (n) s += '-';
    reverse(s.begin(), s.end());
    return s;
}

mt19937_64 rng(20261204);

i128 rand128(int digits) {  // |v| < 10^digits, random sign, often small or with a run of 9s
    i128 v = 0;
    int d = int(rng() % (digits + 1));
    for (int k = 0; k < d; ++k) v = v * 10 + (rng() % 4 == 0 ? 9 : int(rng() % 10));
    return rng() % 2 ? -v : v;
}

BigInt rand_big(int max_limbs) {
    BigInt r;
    int n = int(rng() % (max_limbs + 1));
    int style = int(rng() % 4);
    for (int i = 0; i < n; ++i) {
        int limb = style == 0 ? BASE - 1 : style == 1 ? (rng() % 3 == 0 ? 0 : BASE - 1) : int(rng() % BASE);
        if (style == 3 && rng() % 2) limb = int(rng() % 3);
        r.mag.push_back(limb);
    }
    trim(r.mag);
    r.neg = !r.mag.empty() && rng() % 2;
    return r;
}

bool valid(const BigInt& x) {  // the representation invariant
    for (int v : x.mag)
        if (v < 0 || v >= BASE) return false;
    if (!x.mag.empty() && x.mag.back() == 0) return false;
    return !(x.neg && x.mag.empty());
}

int sgn(const BigInt& x) { return x.mag.empty() ? 0 : (x.neg ? -1 : 1); }

int main() {
    // worked example (base 10^9 here) and the Library Checker sample
    {
        BigInt a(string("9876543")), b(string("345678"));
        assert((a + b).str() == "10222221");
        assert((a - b).str() == "9530865");
        assert((b - a).str() == "-9530865");
        assert((a * b).str() == "3414103631154");
        auto [q, r] = divmod(a, 7);
        assert(q.str() == "1410934" && r == 5);
        const char* in[9][2] = {{"47", "10"}, {"50", "10"}, {"3", "-10"}, {"0", "-10"}, {"-12", "-34"},
                                {"12345678901234567890", "98765432109876543210"},
                                {"-12345678901234567890", "98765432109876543210"},
                                {"-12345678901234567890", "-98765432109876543210"},
                                {"12345678901234567890", "-12345678901234567890"}};
        const char* out[9] = {"57", "60", "-7", "-10", "-46", "111111111011111111100", "86419753208641975320",
                              "-111111111011111111100", "0"};
        for (int k = 0; k < 9; ++k) assert((BigInt(string(in[k][0])) + BigInt(string(in[k][1]))).str() == out[k]);
    }
    // parsing and printing
    assert(BigInt(string("-0")).str() == "0" && !BigInt(string("-0")).neg);
    assert(BigInt(string("+000123")).str() == "123");
    assert(BigInt(string("-000000000000000000001")).str() == "-1");
    assert(BigInt(string("1000000000")).mag == Limbs({0, 1}));
    assert(BigInt(string("1000000007")).str() == "1000000007");  // inner limb 7 printed as 000000007
    assert(BigInt(string("12345678901234567890")).mag == Limbs({234567890, 345678901, 12}));
    assert(BigInt((long long)-9223372036854775807LL - 1).str() == "-9223372036854775808");
    assert(BigInt(0LL).mag.empty() && BigInt(0LL).str() == "0");
    // chains at the limb boundaries
    {
        string nines(45, '9');
        BigInt x(nines), one(1LL);
        assert((x + one).str() == "1" + string(45, '0'));
        assert(((x + one) - one).str() == nines);
        assert((one - (x + one)).str() == "-" + nines);
        assert((x - x).str() == "0" && !(x - x).neg);
        BigInt p(string("1" + string(36, '0')));  // BASE^4
        assert((p - one).mag == Limbs(4, BASE - 1));
        BigInt sq = x * x;  // (10^45 - 1)^2 = 10^90 - 2 * 10^45 + 1
        assert(sq.str() == string(44, '9') + "8" + string(44, '0') + "1");
    }
    // all limbs BASE - 1: the largest cur in mul_abs (UBSan would report an overflow)
    {
        BigInt x;
        x.mag.assign(300, BASE - 1);
        BigInt y = x * x, one(1LL);
        // (B^300 - 1)^2 + 2 (B^300 - 1) + 1 = B^600
        BigInt z = y + x + x + one;
        assert(z.mag.size() == 601 && z.mag.back() == 1);
        for (int i = 0; i < 600; ++i) assert(z.mag[i] == 0);
    }
    // 1. against __int128
    for (int it = 0; it < 200000; ++it) {
        i128 a = rand128(36), b = rand128(36);
        BigInt A(str128(a)), B(str128(b));
        assert(valid(A) && valid(B));
        assert(A.str() == str128(a));
        assert((A + B).str() == str128(a + b));
        assert((A - B).str() == str128(a - b));
        assert(cmp(A, B) == (a < b ? -1 : a > b ? 1 : 0));
        assert((A < B) == (a < b) && (A == B) == (a == b));
        i128 c = rand128(18), d = rand128(18);
        assert((BigInt(str128(c)) * BigInt(str128(d))).str() == str128(c * d));
        long long m = 1 + (long long)(rng() % (it % 2 ? 2147483647ULL : 20ULL));
        if (rng() % 2) m = -m;
        auto [q, r] = divmod(A, m);
        assert(q.str() == str128(a / m) && (i128)r == a % m);  // C++ truncation, remainder of the sign of a
        long long s = (long long)(rng() % 2147483648ULL);
        i128 small = a % (i128)1000000000000000000LL;
        if (small < 0) small = -small;
        assert(make_big(false, mul_small(BigInt(str128(small)).mag, s)).str() == str128(small * s));
    }
    // 2. identities on random big values
    for (int it = 0; it < 3000; ++it) {
        BigInt a = rand_big(40), b = rand_big(40), c = rand_big(25);
        BigInt s = a + b, d = a - b;
        assert(valid(s) && valid(d));
        assert(s - b == a && d + b == a);
        assert(a + b == b + a);
        assert(-(a - b) == b - a);
        BigInt lhs = s * d, rhs = a * a - b * b;
        assert(valid(lhs) && lhs == rhs);
        assert(a * (b + c) == a * b + a * c);
        assert(a * b == b * a && valid(a * b));
        assert(sgn(a * b) == sgn(a) * sgn(b));
        int cab = cmp(a, b);
        assert(cab == sgn(d) && cmp(b, a) == -cab);
        assert(BigInt(a.str()) == a && BigInt(a.str()).str() == a.str());
        long long m = 1 + (long long)(rng() % (it % 3 == 0 ? 10ULL : 2147483647ULL));
        auto [q, r] = divmod(a, m);
        assert(valid(q) && q * BigInt(m) + BigInt(r) == a);
        assert((r >= 0 ? r : -r) < m && (r == 0 || (r < 0) == a.neg));
        assert(make_big(a.neg, mul_small(a.mag, m)) == a * BigInt(m));
        assert(mul_small(a.mag, 0).empty());
    }
    cout << "big-integer: all tests passed\n";
    return 0;
}
