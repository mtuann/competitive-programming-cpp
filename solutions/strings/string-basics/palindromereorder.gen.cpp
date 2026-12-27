// Test generator for CSES 1755 Palindrome Reorder (one string of A-Z, 1 <= n <= 10^6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one string.
//   small  n <= 8 over 1 to 4 different letters; half of the tests get a palindrome, shuffled
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^6 or 999999; shape by seed % 3: 0 one letter only, 1 a shuffled palindrome over A-Z,
//          2 random letters (almost surely NO SOLUTION)
// Edge cases:
//   1. n = 1
//   2. two equal letters
//   3. two different letters (NO SOLUTION)
//   4. the sample AAAACACBA (one odd count)
//   5. three letters, all counts odd (NO SOLUTION)
//   6. all letters equal, odd n
//   7. first and last letter of the alphabet, Z in the middle
//   8. n even with two odd counts (AAAB: NO SOLUTION)
//   9. already a palindrome
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

string shuffled(string s) {
    for (int i = (int)s.size() - 1; i > 0; --i) swap(s[i], s[rnd(0, i)]);
    return s;
}

// The letters of a random palindrome of length n over the first `sigma` letters, in random order.
string solvable(int n, int sigma) {
    string s;
    for (int i = 0; i < n / 2; ++i) s += string(2, char('A' + rnd(0, sigma - 1)));
    if (n % 2 == 1) s += char('A' + rnd(0, sigma - 1));
    return shuffled(s);
}

string random_string(int n, int sigma) {
    string s;
    for (int i = 0; i < n; ++i) s += char('A' + rnd(0, sigma - 1));
    return s;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        const string cases[] = {"A", "BB", "AB", "AAAACACBA", "ABCABCABC", "KKKKK", "ZAA", "AAAB", "ABCCBA"};
        if (seed < 1 || seed > 9) return 3;
        cout << cases[seed - 1] << '\n';
    } else if (mode == "max") {
        int shape = seed % 3, n = 1000000 - (seed / 3) % 2;
        cout << (shape == 0 ? string(n, 'Q') : shape == 1 ? solvable(n, 26) : random_string(n, 26)) << '\n';
    } else {
        int n = rnd(1, 8), sigma = rnd(1, 4);
        cout << (rnd(0, 1) ? solvable(n, sigma) : random_string(n, sigma)) << '\n';
    }
    return 0;
}
