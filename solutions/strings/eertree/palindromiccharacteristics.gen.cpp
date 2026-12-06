// Generator for Codeforces 835D (Palindromic characteristics).
// Usage: ./gen <seed> [small|edge|max]
//   small : a random string of at most 40 lowercase letters over 1-3 letters
//   edge  : the k-th fixed edge case, exit code 3 after the last one
//   max   : |s| = 5000, six shapes chosen by seed
// Edge cases:
//   1  "abba"                   the first statement sample, answer 6 1 0 0
//   2  "abacaba"                the second statement sample, answer 12 4 1 0 0 0 0
//   3  "a"                      the shortest input
//   4  "aa"                     the smallest 2-palindrome
//   5  256 equal letters        k grows to 9: the deepest half-link chain that fits
//   6  "abcdefghij"             only single letters, every k > 1 is zero
//   7  a^256 as a prefix of 300 letters, then random: deep k next to shallow k
//   8  Fibonacci word, 233      many nested palindromes, almost no high k
//   9  Thue-Morse, 256          overlap-free, 2-palindromes up to length 128
//   10 u + reverse(u) doubled to 256: every half is itself a palindrome, so k keeps growing
#include <iostream>
#include <random>
#include <string>

using namespace std;

string fibonacci_word(int at_least) {
    string a = "a", b = "ab";
    while ((int)b.size() < at_least) {
        string c = b + a;
        a = b;
        b = c;
    }
    return b.substr(0, at_least);
}

string thue_morse(int n) {
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + __builtin_parity(i));
    return s;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? stoull(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    const int LIMIT = 5000;

    if (mode == "edge") {
        switch ((int)seed) {
            case 1: cout << "abba\n"; break;
            case 2: cout << "abacaba\n"; break;
            case 3: cout << "a\n"; break;
            case 4: cout << "aa\n"; break;
            case 5: cout << string(256, 'w') << '\n'; break;
            case 6: cout << "abcdefghij\n"; break;
            case 7: {
                string s(256, 'a');
                while ((int)s.size() < 300) s += char('a' + rng() % 3);
                cout << s << '\n';
                break;
            }
            case 8: cout << fibonacci_word(233) << '\n'; break;
            case 9: cout << thue_morse(256) << '\n'; break;
            case 10: {  // u + reverse(u) doubled: even halves that are themselves palindromes
                string s = "ab";
                while ((int)s.size() * 2 <= 256) s = s + string(s.rbegin(), s.rend());
                cout << s << '\n';
                break;
            }
            default: return 3;
        }
        return 0;
    }

    if (mode == "max") {
        string s;
        switch ((int)(seed % 6)) {
            case 0:
                for (int i = 0; i < LIMIT; ++i) s += char('a' + rng() % 26);
                break;
            case 1:
                for (int i = 0; i < LIMIT; ++i) s += char('a' + rng() % 2);
                break;
            case 2: s = string(LIMIT, 'a'); break;
            case 3: {  // a long power of two of equal letters, then noise
                s = string(4096, 'a');
                while ((int)s.size() < LIMIT) s += char('a' + rng() % 2);
                break;
            }
            case 4: s = fibonacci_word(LIMIT); break;
            case 5: s = thue_morse(LIMIT); break;
        }
        cout << s << '\n';
        return 0;
    }

    int alphabet = 1 + (int)(rng() % 3);
    int n = 1 + (int)(rng() % 40);
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + rng() % alphabet);
    cout << s << '\n';
    return 0;
}
