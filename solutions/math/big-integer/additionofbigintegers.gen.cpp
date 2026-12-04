// Test generator for Library Checker Addition of Big Integers: T, then T lines "A B"; print A + B.
// Limits: 1 <= T <= 2 * 10^5, 0 <= |A|, |B| < 10^2000000 (at most 2 * 10^6 digits), no leading zeros,
// the total number of characters of all A and B (minus signs included) is at most 4000002.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 6 cases, up to 30 digits; lengths near the limb width (8, 9, 10, 18, 19 digits) and runs of
//          9s and 0s are favored; one case in five is A = -B or B = 0
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    at the real limits, by seed % 4: one case 10^1999999 + (-(10^1999999 - 1)) (a borrow chain over
//          2 * 10^6 digits, answer 1); 2 * 10^5 short random cases; one case of two random negative
//          2 * 10^6-digit numbers (4000002 characters); 2000 cases of about 1000 digits, mixed signs, half A = -B
// Edge cases:
//   1. the statement sample
//   2. zeros: 0 + 0, 0 + (-5), -5 + 5, 5 + (-5), -0 + -0 (allowed by the validator, printed as 0)
//   3. carry chains across limbs: 999999999 + 1, (10^18 - 1) + 1, -(10^18 - 1) + (-1), (10^45 - 1) + (10^45 - 1)
//   4. borrow chains: 10^18 + (-1), -10^18 + 1, 1 + (-10^18), 10^27 + (-(10^27 - 1))
//   5. results with an inner limb below 10^8 (zero padding): 10^9 + 7, 1000000007 + (-7), 2000000001 + (-1000000002)
//   6. A = -B with 1, 9, 10 and 100 digits (the answer must be 0, never -0)
//   7. very different lengths and both orders of signs: 7 and a 60-digit number
//   8. every pair of 9-digit boundary values {0, 1, 999999999, 1000000000, 999999999999999999,
//      1000000000000000000} with both signs (144 cases)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

vector<pair<string, string>> cs;
void add(const string& a, const string& b) { cs.push_back({a, b}); }
void flush() {
    printf("%zu\n", cs.size());
    for (auto& [a, b] : cs) printf("%s %s\n", a.c_str(), b.c_str());
}
string neg(const string& s) { return s == "0" ? s : "-" + s; }
string pow10(int k) { return "1" + string(k, '0'); }
string nines(int k) { return string(k, '9'); }
string random_num(int len, int style) {  // len digits, first digit nonzero unless len == 1
    string s;
    for (int i = 0; i < len; ++i) {
        int d = style == 1 ? 9 : style == 2 ? (rng() % 4 == 0 ? (int)rnd(1, 9) : 0) : (int)rnd(0, 9);
        if (style == 3) d = rng() % 2 ? 9 : 0;
        s += char('0' + d);
    }
    if (len > 1 && s[0] == '0') s[0] = char('0' + rnd(1, 9));
    return s;
}

bool edge(int c) {
    switch (c) {
        case 1:
            add("47", "10"), add("50", "10"), add("3", "-10"), add("0", "-10"), add("-12", "-34");
            add("12345678901234567890", "98765432109876543210"), add("-12345678901234567890", "98765432109876543210");
            add("-12345678901234567890", "-98765432109876543210"), add("12345678901234567890", "-12345678901234567890");
            break;
        case 2: add("0", "0"), add("0", "-5"), add("-5", "5"), add("5", "-5"), add("-0", "-0"); break;
        case 3:
            add("999999999", "1"), add(nines(18), "1"), add(neg(nines(18)), "-1"), add(nines(45), nines(45));
            break;
        case 4:
            add(pow10(18), "-1"), add(neg(pow10(18)), "1"), add("1", neg(pow10(18))), add(pow10(27), neg(nines(27)));
            break;
        case 5: add(pow10(9), "7"), add("1000000007", "-7"), add("2000000001", "-1000000002"); break;
        case 6:
            for (int len : {1, 9, 10, 100}) {
                string x = random_num(len, 0);
                if (x == "0") x = "4";
                add(x, neg(x)), add(neg(x), x);
            }
            break;
        case 7: {
            string big = random_num(60, 0);
            add("7", big), add(big, "-7"), add("-7", big), add(neg(big), "7");
            break;
        }
        case 8: {
            vector<string> v = {"0", "1", nines(9), pow10(9), nines(18), pow10(18)};
            for (auto& x : v)
                for (auto& y : v)
                    for (int sx = 0; sx < 2; ++sx)
                        for (int sy = 0; sy < 2; ++sy) add(sx ? neg(x) : x, sy ? neg(y) : y);
            break;
        }
        default: return false;
    }
    flush();
    return true;
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int shape = (int)(seed % 4);
        if (shape == 0) {
            add(pow10(1999999), neg(nines(1999999)));  // 2000000 + 1999999 + 1 characters
        } else if (shape == 1) {
            for (int i = 0; i < 200000; ++i) {  // at most 20 characters per case
                string a = random_num((int)rnd(1, 9), 0), b = random_num((int)rnd(1, 9), (int)rnd(0, 3));
                add(rng() % 2 ? neg(a) : a, rng() % 2 ? neg(b) : b);
            }
        } else if (shape == 2) {
            add(neg(random_num(2000000, 0)), neg(random_num(2000000, 0)));  // exactly 4000002 characters
        } else {
            for (int i = 0; i < 2000; ++i) {  // about 2 * 1000 characters per case
                string a = random_num((int)rnd(900, 999), (int)rnd(0, 3));
                string b = i % 2 ? neg(a) : random_num((int)rnd(900, 999), (int)rnd(0, 3));
                add(rng() % 2 ? neg(a) : a, b);
            }
        }
        flush();
        return 0;
    }
    int t = (int)rnd(1, 6);
    for (int i = 0; i < t; ++i) {
        auto len = [&]() {
            int pick = (int)rnd(0, 5);
            return pick == 0 ? (int)rnd(8, 10) : pick == 1 ? (int)rnd(17, 19) : (int)rnd(1, 30);
        };
        string a = random_num(len(), (int)rnd(0, 3)), b = random_num(len(), (int)rnd(0, 3));
        int kind = (int)rnd(0, 4);
        if (kind == 0) b = a;   // with the sign flip below: often A = -B
        if (kind == 1) b = "0";
        bool sa = rng() % 2, sb = kind == 0 ? !sa : rng() % 2;
        add(sa ? neg(a) : a, sb ? neg(b) : b);
    }
    flush();
    return 0;
}
