// Library Checker Addition of Big Integers: T cases "A B", print A + B; 1 <= T <= 2 * 10^5,
// 0 <= |A|, |B| < 10^2000000, the total length of all A and B (signs included) is at most 4000002.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/big-integer/
// The limb code is trim, cmp_abs, add_abs, sub_abs and the reading / printing of templates/math/big-integer.cpp.
#include <algorithm>
#include <cstdio>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

using Limbs = vector<int>;
const int BASE = 1000000000, WIDTH = 9;

void trim(Limbs& a) {
    while (!a.empty() && a.back() == 0) a.pop_back();
}

int cmp_abs(const Limbs& a, const Limbs& b) {
    if (a.size() != b.size()) return a.size() < b.size() ? -1 : 1;
    for (int i = (int)a.size() - 1; i >= 0; --i)
        if (a[i] != b[i]) return a[i] < b[i] ? -1 : 1;
    return 0;
}

Limbs add_abs(const Limbs& a, const Limbs& b) {
    Limbs c;
    int carry = 0;
    for (size_t i = 0; i < max(a.size(), b.size()) || carry; ++i) {
        int s = carry + (i < a.size() ? a[i] : 0) + (i < b.size() ? b[i] : 0);
        carry = s >= BASE;
        c.push_back(carry ? s - BASE : s);
    }
    return c;
}

Limbs sub_abs(const Limbs& a, const Limbs& b) {  // needs |a| >= |b|
    Limbs c(a.size());
    int borrow = 0;
    for (size_t i = 0; i < a.size(); ++i) {
        int s = a[i] - borrow - (i < b.size() ? b[i] : 0);
        borrow = s < 0;
        c[i] = borrow ? s + BASE : s;
    }
    trim(c);
    return c;
}

// reads "-123..." into (neg, limbs); "-0" becomes (false, {})
void parse(const string& s, bool& neg, Limbs& mag) {
    int start = (s[0] == '-' || s[0] == '+') ? 1 : 0;
    mag.clear();
    for (int end = (int)s.size(); end > start; end -= WIDTH) {
        int begin = max(start, end - WIDTH), limb = 0;
        for (int k = begin; k < end; ++k) limb = limb * 10 + (s[k] - '0');
        mag.push_back(limb);
    }
    trim(mag);
    neg = !mag.empty() && s[0] == '-';
}

void print(bool neg, const Limbs& mag, string& out) {
    if (mag.empty()) {
        out += "0\n";
        return;
    }
    if (neg) out += '-';
    out += to_string(mag.back());
    char buf[16];
    for (int i = (int)mag.size() - 2; i >= 0; --i) {
        snprintf(buf, sizeof buf, "%09d", mag[i]);  // inner limbs keep their leading zeros
        out += buf;
    }
    out += '\n';
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    if (!(cin >> t)) return 0;
    string sa, sb, out;
    bool na, nb;
    Limbs a, b;
    while (t--) {
        cin >> sa >> sb;
        parse(sa, na, a);
        parse(sb, nb, b);
        if (na == nb) {
            print(na, add_abs(a, b), out);  // same sign: add magnitudes, keep the sign
        } else if (cmp_abs(a, b) >= 0) {
            Limbs c = sub_abs(a, b);
            print(na && !c.empty(), c, out);  // the larger magnitude gives the sign; 0 is never negative
        } else {
            print(nb, sub_abs(b, a), out);
        }
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
