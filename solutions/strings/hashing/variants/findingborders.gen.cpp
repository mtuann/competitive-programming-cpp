// Test generator for CSES 1732 Finding Borders (1 <= n <= 1e6, letters a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one string.
//   small  length 1..16: a short block over "ab"/"abc" repeated (many borders), sometimes with one letter
//          changed, or a random word over 1-3 letters
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6; shape by seed % 4: 0 a^n (every length is a border), 1 Thue-Morse prefix (cube-free,
//          few borders), 2 a random block of length 1000 repeated, 3 random a-z with the first letter
//          copied to the end (the checker of run_cpp_tests needs a non-empty output)
// Edge cases:
//   1. n = 1 (no border, empty line)   2. all letters equal (aaaaaa)
//   3. no border (abcdef)              4. the CSES sample abcababcab (2 5)
//   5. nested borders (abacaba)        6. a near-border: aaaaab
//   7. Thue-Morse word of length 2048 = S T: prefix S and suffix T collide mod 2^64 for every odd base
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

string repeated(const string &block, int n) {
    string s;
    while ((int)s.size() < n) s += block;
    s.resize(n);
    return s;
}

string thue_morse(int n) {
    string w(n, 'a');
    for (int i = 0; i < n; ++i)
        if (__builtin_popcount(i) & 1) w[i] = 'b';
    return w;
}

bool edge(int k) {
    const char *cases[] = {"x", "aaaaaa", "abcdef", "abcababcab", "abacaba", "aaaaab"};
    if (k >= 1 && k <= 6) {
        cout << cases[k - 1] << '\n';
        return true;
    }
    if (k == 7) {
        cout << thue_morse(2048) << '\n';
        return true;
    }
    return false;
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
        string s;
        if (shape == 0) s = string(N, 'a');
        else if (shape == 1) s = thue_morse(N);
        else if (shape == 2) s = repeated(word(1000, 2), N);
        else {
            s = word(N, 26);
            s.back() = s.front();
        }
        cout << s << '\n';
        return 0;
    }
    int n = (int)rnd(1, 16);
    string s;
    if (rnd(0, 2) > 0) {
        s = repeated(word((int)rnd(1, 4), (int)rnd(2, 3)), n);
        if (rnd(0, 2) == 0) s[rnd(0, n - 1)] = 'c';
    } else s = word(n, (int)rnd(1, 3));
    cout << s << '\n';
    return 0;
}
