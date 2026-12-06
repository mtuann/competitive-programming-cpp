// Test generator for CSES 1733 Finding Periods (1 <= n <= 1e6, letters a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one string.
//   small  length 1..16: a short block over "ab"/"abc" repeated with a partial last block,
//          sometimes with one changed letter, or a random word over 1-3 letters
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6; shape by seed % 4: 0 a^n (every p is a period), 1 (ab)^(n/2) with a partial
//          end, 2 a random block of length 1000 repeated with the last letter changed, 3 random a-z
// Edge cases:
//   1. n = 1                      2. all letters equal (aaaaaa)
//   3. no period but n (abcdef)    4. the CSES sample abcabca (partial last block)
//   5. full repetition (abcabc)    6. aabcaabxaaaz (the worked example of the Z page)
//   7. a block with one changed last letter (aaaaab)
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

bool edge(int k) {
    const char *cases[] = {"x", "aaaaaa", "abcdef", "abcabca", "abcabc", "aabcaabxaaaz", "aaaaab"};
    if (k < 1 || k > 7) return false;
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
        int shape = (int)(seed % 4);
        string s;
        if (shape == 0) s = string(N, 'a');
        else if (shape == 1) s = repeated("ab", N - 1);
        else if (shape == 2) {
            s = repeated(word(1000, 2), N);
            s.back() = s.back() == 'a' ? 'b' : 'a';
        } else s = word(N, 26);
        cout << s << '\n';
        return 0;
    }
    int n = (int)rnd(1, 16);
    string s;
    if (rnd(0, 2) > 0) {
        s = repeated(word((int)rnd(1, 4), (int)rnd(2, 3)), n);
        if (rnd(0, 1)) s[rnd(0, n - 1)] = 'c';
    } else s = word(n, (int)rnd(1, 3));
    cout << s << '\n';
    return 0;
}
