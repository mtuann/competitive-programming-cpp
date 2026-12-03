// Test generator for Codeforces 427D Match & Catch.
// Limits: 1 <= |s1|, |s2| <= 5000, a-z.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  two strings of length 1..10 over 1-3 letters (the same letters for both)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |s1| = |s2| = 5000; by (seed - 1) % 4: a^5000 twice (answer 5000, the longest possible), the same
//          random string over {a, b} twice, independent random strings over 26 letters, a Fibonacci word
//          and its rotation
// Edge cases:
//   1-4. the four statement samples (2, 1, -1, 3)
//   5. a / a (1)
//   6. aa / aa (2: a occurs twice in each, aa once)
//   7. a^30 / a^29 (-1: a^29 occurs twice in a^30 and a^30 is not in a^29)
//   8. a^30 / a^30 (30)
//   9. ab / ba (1)
//  10. no common letter: abc / xyz (-1)
//  11. the same random string of length 40 over {a, b} twice
//  12. ab / abab (-1: every substring of ab occurs twice in abab)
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

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    string a, b;
    if (mode == "edge") {
        switch (seed) {
        case 1: a = "apple", b = "pepperoni"; break;
        case 2: a = "lover", b = "driver"; break;
        case 3: a = "bidhan", b = "roy"; break;
        case 4: a = "testsetses", b = "teeptes"; break;
        case 5: a = "a", b = "a"; break;
        case 6: a = "aa", b = "aa"; break;
        case 7: a = string(30, 'a'), b = string(29, 'a'); break;
        case 8: a = string(30, 'a'), b = string(30, 'a'); break;
        case 9: a = "ab", b = "ba"; break;
        case 10: a = "abc", b = "xyz"; break;
        case 11: a = b = random_text(40, 2); break;
        case 12: a = "ab", b = "abab"; break;
        default: return 3;
        }
    } else if (mode == "max") {
        const int N = 5000;
        int shape = (int)((seed - 1) % 4);  // --max 3 runs shapes 0, 1, 2
        if (shape == 0) a = b = string(N, 'a');
        else if (shape == 1) a = b = random_text(N, 2);
        else if (shape == 2) a = random_text(N, 26), b = random_text(N, 26);
        else a = fibonacci(N), b = a.substr(1) + a[0];
    } else {
        int sigma = rnd(1, 3);
        a = random_text(rnd(1, 10), sigma);
        b = random_text(rnd(1, 10), sigma);
    }
    printf("%s\n%s\n", a.c_str(), b.c_str());
    return 0;
}
