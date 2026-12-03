// Test generator for Codeforces 123D String.
// Limits: 1 <= |s| <= 10^5, a-z.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  a string of length 1..40 over 1-3 letters
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |s| = 10^5; by (seed - 1) % 4: a^n (the largest answer, about 1.7 * 10^14), random over {a, b},
//          random over 26 letters, a Fibonacci word
// Edge cases:
//   1. one letter "z"
//   2-4. the three statement samples: aaaa (20), abcdef (21), abacabadabacaba (188)
//   5. a^60 (needs 64-bit as soon as n is large; here it checks the formula on one long chain)
//   6. (ab)^30
//   7. a Fibonacci word of length 55
//   8. the 26 letters once each (every substring occurs once)
//   9. aab repeated 15 times
//  10. ab, then b a^40 (a long leaf edge next to a deep chain)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }
string random_text(int n, int sigma) {
    string s(n, 'a');
    for (auto &c : s) c = char('a' + rnd(0, sigma - 1));
    return s;
}
string fibonacci(int n) {
    string a = "a", b = "ab";
    while ((int)b.size() < n) {
        string c = b + a;
        a = b;
        b = c;
    }
    return b.substr(0, n);
}
string repeat(const string &x, int times) {
    string s;
    while (times--) s += x;
    return s;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    string s;
    if (mode == "edge") {
        switch (seed) {
        case 1: s = "z"; break;
        case 2: s = "aaaa"; break;
        case 3: s = "abcdef"; break;
        case 4: s = "abacabadabacaba"; break;
        case 5: s = string(60, 'a'); break;
        case 6: s = repeat("ab", 30); break;
        case 7: s = fibonacci(55); break;
        case 8: s = "abcdefghijklmnopqrstuvwxyz"; break;
        case 9: s = repeat("aab", 15); break;
        case 10: s = "abb" + string(40, 'a'); break;
        default: return 3;
        }
    } else if (mode == "max") {
        const int N = 100000;
        int shape = (int)((seed - 1) % 4);  // --max 3 runs shapes 0, 1, 2
        s = shape == 0 ? string(N, 'a') : shape == 1 ? random_text(N, 2) : shape == 2 ? random_text(N, 26) : fibonacci(N);
    } else {
        s = random_text(rnd(1, 40), rnd(1, 3));
    }
    printf("%s\n", s.c_str());
    return 0;
}
