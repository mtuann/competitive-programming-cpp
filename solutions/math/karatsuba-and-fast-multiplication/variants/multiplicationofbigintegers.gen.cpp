// Test generator for Library Checker Multiplication of Big Integers
// (T <= 2e5, |A|, |B| < 10^(2e6), total characters <= 4e6 + 2).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints T, then T lines "A B".
//   small  T = 1..5, lengths 1..150 digits (crosses the cutoff of 32 limbs = 128 digits), signs random
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 4: 0 two numbers of 2e6 nines (largest carries and intermediates),
//          1 two random 2e6-digit numbers with signs, 2 unbalanced: 2e6 x 10 digits and 1999990 x 2 digits (two cases),
//          3 T = 2e5 cases of 9 digits each (many tiny products)
// Edge cases:
//   1. zeros: 0 0, 0 -5, -7 0 (no "-0")        2. single digits with signs: 9 9, -9 9, -1 -1
//   3. 9999...9 (300 digits) squared: carry chains through every limb
//   4. powers of ten 10^129 x 10^200: limbs of zeros, length not a multiple of 4
//   5. unbalanced: 1000 digits x 3 digits     6. lengths 129 and 1000 digits (odd padding, chunking)
//   7. the Library Checker sample (9 cases)   8. 512 digits of 9 times 512 digits of 9 (a power of two in limbs)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string number(int len, bool allow_neg) {
    string s(len, '0');
    for (int i = 0; i < len; ++i) s[i] = char('0' + rnd(0, 9));
    if (len > 1 && s[0] == '0') s[0] = char('0' + rnd(1, 9));
    if (s == "0") return s;
    return (allow_neg && rnd(0, 1)) ? "-" + s : s;
}

void out(const vector<pair<string, string>>& cases) {
    string o = to_string(cases.size()) + "\n";
    for (auto& [a, b] : cases) o += a + " " + b + "\n";
    cout << o;
}

bool edge(int k) {
    switch (k) {
        case 1: out({{"0", "0"}, {"0", "-5"}, {"-7", "0"}}); return true;
        case 2: out({{"9", "9"}, {"-9", "9"}, {"-1", "-1"}}); return true;
        case 3: out({{string(300, '9'), string(300, '9')}}); return true;
        case 4: out({{"1" + string(129, '0'), "1" + string(200, '0')}}); return true;
        case 5: out({{number(1000, true), "-123"}}); return true;
        case 6: out({{number(129, true), number(1000, true)}}); return true;
        case 7: out({{"47", "10"}, {"50", "10"}, {"3", "-10"}, {"0", "-10"}, {"-12", "-34"},
                     {"12345678901234567890", "98765432109876543210"},
                     {"-12345678901234567890", "98765432109876543210"},
                     {"-12345678901234567890", "-98765432109876543210"},
                     {"12345678901234567890", "-12345678901234567890"}});
                return true;
        case 8: out({{string(512, '9'), string(512, '9')}}); return true;
        default: return false;
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int shape = (int)(seed % 4);
        if (shape == 0) out({{string(2000000, '9'), string(2000000, '9')}});
        else if (shape == 1) out({{number(2000000, true), number(2000000, true)}});
        else if (shape == 2) out({{number(2000000, false), number(10, false)}, {number(1999990, false), number(2, false)}});  // 4000002 characters, no signs
        else {
            vector<pair<string, string>> cases(200000);
            for (auto& c : cases) c = {number(9, true), number(9, true)};
            out(cases);
        }
        return 0;
    }
    int T = (int)rnd(1, 5);
    vector<pair<string, string>> cases(T);
    for (auto& c : cases) c = {number((int)rnd(1, 150), true), number((int)rnd(1, 150), true)};
    out(cases);
    return 0;
}
