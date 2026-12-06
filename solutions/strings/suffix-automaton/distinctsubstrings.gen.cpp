// Test generator for CSES Distinct Substrings: one lowercase string s (1 <= |s| <= 10^5).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  |s| <= 60, alphabet of 1 to 3 letters: enough clones to break a wrong split
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |s| = 10^5; by seed % 6: random over 26 letters, random over 2 letters, all equal,
//          periodic with a small period, the Fibonacci word (few distinct substrings, many clones),
//          the Thue-Morse word (overlap-free, the opposite shape)
// Edge cases (all small enough for the set-of-substrings brute force):
//   1. |s| = 1 ("a")
//   2. the statement sample "abaa" (answer 8)
//   3. the worked example "abaabb" (answer 16, exactly one clone)
//   4. all equal: 300 copies of 'a' (answer 300, no clone is ever created)
//   5. alternating "abab...", length 300 (answer 599)
//   6. "banana" and "mississippi" concatenated with a separator letter
//   7. the whole alphabet once, then the whole alphabet again: every clone case fires
//   8. the Fibonacci word of length 233
//   9. the Thue-Morse word of length 256
//  10. 300 random letters over an alphabet of 2 with one single foreign letter in the middle
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

string random_string(int n, int sigma) {
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + rng() % (unsigned)sigma);
    return s;
}

string fibonacci_word(int n) {
    string a = "a", b = "ab";
    while ((int)b.size() < n) {
        string c = b + a;
        a = b;
        b = c;
    }
    b.resize(n);
    return b;
}

string thue_morse(int n) {
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + __builtin_popcount((unsigned)i) % 2);
    return s;
}

bool edge(int c) {
    string s;
    switch (c) {
        case 1: s = "a"; break;
        case 2: s = "abaa"; break;
        case 3: s = "abaabb"; break;
        case 4: s = string(300, 'a'); break;
        case 5: for (int i = 0; i < 300; ++i) s += char('a' + i % 2); break;
        case 6: s = "bananaxmississippi"; break;
        case 7: for (int r = 0; r < 2; ++r) for (int i = 0; i < 26; ++i) s += char('a' + i); break;
        case 8: s = fibonacci_word(233); break;
        case 9: s = thue_morse(256); break;
        case 10:
            s = random_string(300, 2);
            s[150] = 'z';
            break;
        default: return false;
    }
    printf("%s\n", s.c_str());
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    string s;
    if (mode == "max") {
        const int N = 100000;
        switch ((int)(seed % 6)) {
            case 0: s = random_string(N, 26); break;
            case 1: s = random_string(N, 2); break;
            case 2: s = string(N, 'a'); break;
            case 3: {
                string block = random_string(rnd(1, 7), 2);
                while ((int)s.size() < N) s += block;
                s.resize(N);
                break;
            }
            case 4: s = fibonacci_word(N); break;
            default: s = thue_morse(N); break;
        }
    } else {
        s = random_string(rnd(1, 60), rnd(1, 3));
    }
    printf("%s\n", s.c_str());
    return 0;
}
