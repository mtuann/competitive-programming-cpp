// Test generator for Luogu P3804: one lowercase string S (1 <= |S| <= 10^6).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  |S| <= 60 over 1 to 3 letters: clones are frequent and the brute force is instant
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |S| = 10^6; by seed % 6: random over 26 letters, random over 2 letters, all equal,
//          periodic with a small period, the Fibonacci word, the Thue-Morse word
// Edge cases (all small enough for the map-of-substrings brute force):
//   1. the statement sample "abab" (answer 4)
//   2. |S| = 1: no substring occurs twice, the answer is 0
//   3. every letter different ("abcdefghij"): still 0, the "print 0 if none" branch
//   4. all equal: 200 copies of 'a' (the best is the single letter, 200 * 1)
//   5. two halves "a"*100 + "b"*100: the answer comes from a long repeated block
//   6. the worked example "abaabb" and "aabaabaab" (classes created by a clone win here)
//   7. periodic "abcabcabc..." of length 198: overlapping occurrences
//   8. the Fibonacci word of length 233: many clones, long repeats
//   9. the Thue-Morse word of length 128: square-free, so no long repeat at one position
//  10. 200 random letters over 2, with a 30-letter block repeated three times inside
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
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
        case 1: s = "abab"; break;
        case 2: s = "a"; break;
        case 3: s = "abcdefghij"; break;
        case 4: s = string(200, 'a'); break;
        case 5: s = string(100, 'a') + string(100, 'b'); break;
        case 6: s = "abaabb"; break;
        case 7: for (int i = 0; i < 198; ++i) s += char('a' + i % 3); break;
        case 8: s = fibonacci_word(233); break;
        case 9: s = thue_morse(128); break;
        case 10: {
            string block = random_string(30, 2);
            s = random_string(50, 2) + block + random_string(20, 2) + block + random_string(20, 2) + block;
            break;
        }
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
        const int N = 1000000;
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
