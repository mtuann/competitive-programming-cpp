// Test generator for CSES 1639 Edit Distance (1 <= n, m <= 5000, letters A-Z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints a, then b.
//   small  n, m = 1..6 over 1..3 letters (readable, the BFS brute force stays fast)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 5000; shape by seed % 4: 0 random A-Z, 1 random over AB, 2 all A vs all B (answer 5000),
//          3 b = a with a few random edits (small answer)
// Edge cases:
//   1. n = m = 1, equal (0)              2. n = m = 1, different (1)
//   3. sample LOVE MOVIE (2)             4. one string a prefix of the other: AB ABAB (2)
//   5. equal strings ABCABC (0)          6. reversed ABCD DCBA (4)
//   7. no common letter AAA BBBBB (5)    8. lengths 1 and 6: A BBBBBA (5)
//   9. shift by one ABCDE BCDEA (2: delete A, insert A)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
string word(int n, int k) {
    string s;
    for (int i = 0; i < n; ++i) s += char('A' + rnd(0, k - 1));
    return s;
}

bool edge(int k) {
    const char *cases[][2] = {{"A", "A"},       {"A", "B"},       {"LOVE", "MOVIE"}, {"AB", "ABAB"},   {"ABCABC", "ABCABC"},
                              {"ABCD", "DCBA"}, {"AAA", "BBBBB"}, {"A", "BBBBBA"},   {"ABCDE", "BCDEA"}};
    if (k < 1 || k > 9) return false;
    cout << cases[k - 1][0] << '\n' << cases[k - 1][1] << '\n';
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 5000;
        int shape = (int)(seed % 4);
        string a, b;
        if (shape == 0) a = word(N, 26), b = word(N, 26);
        else if (shape == 1) a = word(N, 2), b = word(N, 2);
        else if (shape == 2) a = string(N, 'A'), b = string(N, 'B');
        else {
            a = word(N, 26), b = a;
            for (int t = 0; t < 20; ++t) b[rnd(0, N - 1)] = char('A' + rnd(0, 25));
        }
        cout << a << '\n' << b << '\n';
        return 0;
    }
    int k = (int)rnd(1, 3);
    cout << word((int)rnd(1, 6), k) << '\n' << word((int)rnd(1, 6), k) << '\n';
    return 0;
}
