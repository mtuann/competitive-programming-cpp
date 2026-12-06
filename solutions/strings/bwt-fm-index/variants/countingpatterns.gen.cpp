// Test generator for CSES Counting Patterns (1 <= n <= 1e5, 1 <= k <= 5e5, total pattern length <= 5e5, a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  text of length 1..12 over a..c (sometimes a..b or one letter), k = 1..8 patterns of length 1..6, half
//          of them substrings of the text (many repeats and overlaps), some longer than the text
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 3: 0 random a-z text, 5e5 patterns of length 1 (k at its limit);
//          1 text all 'a', patterns "a" * len (counts up to 1e5, longest intervals), total length 5e5;
//          2 text over a-b, 2500 patterns of length 200 cut from the text (long backward searches)
// Edge cases:
//   1. n = 1: text "a", patterns "a", "b", "aa"
//   2. the CSES sample
//   3. pattern equal to the whole text, and one character longer
//   4. letters absent from the text: "z", "az", "za"
//   5. periodic text "abababab": overlapping occurrences "aba", "abab", "ba", "bb"
//   6. all 26 single letters on a text that contains each letter once
//   7. text "zzzz...z" (n = 1e5) and the pattern "z" repeated 1e5 times (one occurrence, the longest search)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const string& s, const vector<string>& ps) {
    string out = s + "\n" + to_string(ps.size()) + "\n";
    for (const string& p : ps) out += p + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print("a", {"a", "b", "aa"}); return true;
        case 2: print("aybabtu", {"bab", "abc", "a"}); return true;
        case 3: print("abcab", {"abcab", "abcabc", "ab", "b"}); return true;
        case 4: print("abcabc", {"z", "az", "za", "c"}); return true;
        case 5: print("abababab", {"aba", "abab", "ba", "bb", "b"}); return true;
        case 6: {
            string s = "qwertyuiopasdfghjklzxcvbnm";
            vector<string> ps;
            for (char c = 'a'; c <= 'z'; ++c) ps.push_back(string(1, c));
            print(s, ps);
            return true;
        }
        case 7: print(string(100000, 'z'), {string(100000, 'z'), "z"}); return true;
        default: return false;
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    string s;
    vector<string> ps;
    if (mode == "max") {
        int shape = (int)(seed % 3), n = 100000;
        if (shape == 0) {
            for (int i = 0; i < n; ++i) s += (char)('a' + rnd(0, 25));
            for (int i = 0; i < 500000; ++i) ps.push_back(string(1, (char)('a' + rnd(0, 25))));
        } else if (shape == 1) {
            s = string(n, 'a');
            long long left = 500000;
            while (left > 0) {
                long long len = min(left, rnd(1, 2000));
                ps.push_back(string(len, 'a'));
                left -= len;
            }
        } else {
            for (int i = 0; i < n; ++i) s += (char)('a' + rnd(0, 1));
            for (int i = 0; i < 2500; ++i) ps.push_back(s.substr(rnd(0, n - 200), 200));
        }
        print(s, ps);
        return 0;
    }
    int alpha = (int)rnd(1, 3), n = (int)rnd(1, 12), k = (int)rnd(1, 8);
    for (int i = 0; i < n; ++i) s += (char)('a' + rnd(0, alpha - 1));
    for (int i = 0; i < k; ++i) {
        if (rnd(0, 1)) {
            int a = (int)rnd(0, n - 1), len = (int)rnd(1, n - a);
            ps.push_back(s.substr(a, len));
        } else {
            int len = (int)rnd(1, 6);
            string p;
            for (int j = 0; j < len; ++j) p += (char)('a' + rnd(0, alpha));  // one letter beyond the text's alphabet
            ps.push_back(p);
        }
    }
    print(s, ps);
    return 0;
}
