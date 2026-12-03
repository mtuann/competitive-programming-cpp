// Test generator for CSES 1753 String Matching (1 <= n, m <= 1e6, letters a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints the text, then the pattern.
//   small  text of length 1..14 and pattern of length 1..5 over "ab" or "abc" (repetitive, so
//          borders, fall-backs and overlapping matches are common); sometimes the pattern is cut
//          from the text, sometimes it is longer than the text
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m-ish limits; shape by seed % 4: 0 text a^1e6 with pattern a^5e5 (500001 overlapping
//          matches), 1 text a^1e6 with pattern a^999b (the naive scan's worst case, 0 matches),
//          2 random "ab" text with a pattern of length 20 cut from it, 3 random a-z text and pattern
//          a^1e6 (m = n)
// Edge cases:
//   1. n = m = 1, a match            2. n = m = 1, no match        3. m > n (answer 0)
//   4. pattern = text                5. text aaaaa, pattern aa (overlaps: 4)
//   6. text abababcababab, pattern abab (worked example: 4 matches, one mismatch in the middle)
//   7. text aaab, pattern aab (restarting at 0 after a mismatch misses it)
//   8. text ababa, pattern aba (resetting to 0 after a full match misses the second)
//   9. no match at all, pattern of the same letters in another order
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string word(int len, int sigma) {
    string w(len, 'a');
    for (auto &c : w) c = char('a' + rnd(0, sigma - 1));
    return w;
}

void print(const string &t, const string &p) { cout << t << '\n' << p << '\n'; }

bool edge(int k) {
    switch (k) {
        case 1: print("a", "a"); return true;
        case 2: print("a", "b"); return true;
        case 3: print("ab", "abc"); return true;
        case 4: print("abcab", "abcab"); return true;
        case 5: print("aaaaa", "aa"); return true;
        case 6: print("abababcababab", "abab"); return true;
        case 7: print("aaab", "aab"); return true;
        case 8: print("ababa", "aba"); return true;
        case 9: print("abcabcabc", "cba"); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 1000000;
        int shape = (int)(seed % 4);
        if (shape == 0) print(string(N, 'a'), string(N / 2, 'a'));
        else if (shape == 1) print(string(N, 'a'), string(999, 'a') + "b");
        else if (shape == 2) {
            string t = word(N, 2);
            int at = (int)rnd(0, N - 20);
            print(t, t.substr(at, 20));
        } else print(word(N, 26), string(N, 'a'));
        return 0;
    }
    int sigma = (int)rnd(2, 3);
    string t = word((int)rnd(1, 14), sigma);
    string p;
    if (rnd(0, 2) == 0 && t.size() >= 2) {  // a piece of the text: at least one match
        int len = (int)rnd(1, min<long long>(5, t.size()));
        p = t.substr(rnd(0, t.size() - len), len);
    } else p = word((int)rnd(1, 5), sigma);
    print(t, p);
    return 0;
}
