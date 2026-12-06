// Test generator for AtCoder EDPC F LCS (1 <= |s|, |t| <= 3000, lowercase letters).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints s, then t.
//   small  lengths 1..10 over 1..4 letters (many ties, so several LCS strings are valid)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |s| = |t| = 3000; shape by seed % 4: 0 random a-z, 1 random over ab, 2 equal strings (LCS = 3000),
//          3 disjoint alphabets except one shared letter (LCS length 1; the empty answer is edge case 1)
// Edge cases:
//   1. a z (empty LCS, the answer line is empty)   2. a a (1)
//   3. sample axyb abyxb (axb or ayb)              4. like sample 2, aa xayaa (aa)
//   5. sample abracadabra avadakedavra (7)         6. equal strings abcabc abcabc
//   7. reversed abcd dcba (any single letter)      8. one letter vs ten: b aaaaaaaaab
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
string word(int n, int k, char base = 'a') {
    string s;
    for (int i = 0; i < n; ++i) s += char(base + rnd(0, k - 1));
    return s;
}

bool edge(int k) {
    const char *cases[][2] = {{"a", "z"},           {"a", "a"},           {"axyb", "abyxb"}, {"aa", "xayaa"},
                              {"abracadabra", "avadakedavra"}, {"abcabc", "abcabc"}, {"abcd", "dcba"}, {"b", "aaaaaaaaab"}};
    if (k < 1 || k > 8) return false;
    cout << cases[k - 1][0] << '\n' << cases[k - 1][1] << '\n';
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 3000;
        int shape = (int)(seed % 4);
        string s, t;
        if (shape == 0) s = word(N, 26), t = word(N, 26);
        else if (shape == 1) s = word(N, 2), t = word(N, 2);
        else if (shape == 2) s = word(N, 26), t = s;
        else s = word(N, 13), t = word(N, 13, 'n'), s[N / 2] = t[N / 3] = 'z';
        cout << s << '\n' << t << '\n';
        return 0;
    }
    int k = (int)rnd(1, 4);
    cout << word((int)rnd(1, 10), k) << '\n' << word((int)rnd(1, 10), k) << '\n';
    return 0;
}
