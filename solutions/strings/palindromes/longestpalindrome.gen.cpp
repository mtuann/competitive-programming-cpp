// Test generator for CSES 1111 Longest Palindrome (1 <= n <= 1e6, letters a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one string.
//   small  length 1..14 over "ab" or "abc"; half of the time a random palindrome is planted inside a
//          random string (so long odd and even answers both occur)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6; shape by seed % 5: 0 a^n (every centre expands to the border: the naive worst
//          case), 1 random "ab", 2 random a-z (answers of length 1-3), 3 the Zimin word abacabadabacaba...
//          (nested palindromes, many mirror copies), 4 (ab)^(n/2) with one letter changed in the middle
// Edge cases:
//   1. n = 1                                   2. all letters different (answer length 1, any letter)
//   3. all letters equal (the whole string)    4. the answer is even (xabbay)
//   5. the answer is the whole string, odd     6. the answer at the very end (abcdcc... ends with the palindrome)
//   7. the answer at the very start            8. two different answers of the same length (several valid)
//   9. abaxabaxabb (worked example: inside, edge and clipped mirror copies)
//   10. the official sample (aybabtu)
//   11. aaaaba: copying d1[mirror] without the min(..., r - i + 1) cap claims aaaba
//   12. aabbaba: the even mirror l + r - i (instead of l + r - i + 1) claims abbaba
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
    const char *cases[] = {"a", "abcdef", "aaaaaa", "xabbay", "abcdcba", "xyzabcba", "abacabaxyz", "abaxcdc", "abaxabaxabb", "aybabtu", "aaaaba", "aabbaba"};
    if (k < 1 || k > 12) return false;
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
        int shape = (int)(seed % 5);
        string s;
        if (shape == 0) s = string(N, 'a');
        else if (shape == 1) s = word(N, 2);
        else if (shape == 2) s = word(N, 26);
        else if (shape == 3) {
            s = "a";
            for (char c = 'b'; (int)s.size() < N; ++c) s = s + c + s;  // Zimin word
            s.resize(N);
        } else {
            for (int i = 0; i < N; ++i) s += (i % 2 ? 'b' : 'a');
            s[N / 2] = 'c';
        }
        cout << s << '\n';
        return 0;
    }
    int sigma = (int)rnd(2, 3), n = (int)rnd(1, 14);
    string s = word(n, sigma);
    if (rnd(0, 1) && n >= 2) {  // plant a palindrome
        int len = (int)rnd(2, n), at = (int)rnd(0, n - len);
        string half = word((len + 1) / 2, sigma);
        string pal = half + string(half.rbegin() + (len % 2), half.rend());
        s.replace(at, len, pal);
    }
    cout << s << '\n';
    return 0;
}
