// Test generator for CSES 2107 String Functions (1 <= n <= 1e6, letters a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one string.
//   small  length 1..14, a repeated short block with a tweak or a random word over 1-3 letters
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6; shape by seed % 3: 0 a^n, 1 a random block of length 3 repeated with one
//          changed letter in the middle, 2 random a-z
// Edge cases:
//   1. n = 1                         2. aaaaa (z[i] = n - i, pi[i] = i)
//   3. abacaba (borders a and aba)   4. aabcaabxaaaz (Z-box case "touches r" at i = 9)
//   5. ababaca (pi chain 3 -> 1 -> 0) 6. abcdef (all zeros)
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

bool edge(int k) {
    const char *cases[] = {"q", "aaaaa", "abacaba", "aabcaabxaaaz", "ababaca", "abcdef"};
    if (k < 1 || k > 6) return false;
    cout << cases[k - 1] << '\n';
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 1000000;
        int shape = (int)(seed % 3);
        string s;
        if (shape == 0) s = string(N, 'a');
        else if (shape == 1) {
            string b = word(3, 2);
            while ((int)s.size() < N) s += b;
            s.resize(N);
            s[N / 2] = 'z';
        } else s = word(N, 26);
        cout << s << '\n';
        return 0;
    }
    int n = (int)rnd(1, 14);
    string s;
    if (rnd(0, 1)) {
        string b = word((int)rnd(1, 3), (int)rnd(2, 3));
        while ((int)s.size() < n) s += b;
        s.resize(n);
        if (rnd(0, 1)) s[rnd(0, n - 1)] = 'c';
    } else s = word(n, (int)rnd(1, 3));
    cout << s << '\n';
    return 0;
}
