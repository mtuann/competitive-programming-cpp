// Generator for Timus 1960 (Palindromes and Super Abilities).
// Usage: ./gen <seed> [small|edge|max]
//   small : a random string of at most 60 lowercase letters over 1-3 letters
//   edge  : the k-th fixed edge case, exit code 3 after the last one
//   max   : |s| = 1e5, six shapes chosen by seed
// Edge cases:
//   1  "a"                      the shortest input
//   2  "aba"                    the statement sample
//   3  "abaabab"                the worked example of the topic page
//   4  "aababbaa"               the last append creates no new node
//   5  300 equal letters        n distinct palindromes, the longest suffix link chain
//   6  "abcdefghij"             only single letters are palindromes
//   7  alternating ababab...    every prefix adds exactly one palindrome
//   8  Fibonacci word, 233      many nested palindromes
//   9  Thue-Morse, 256          overlap-free, the whole word is a palindrome
//   10 random over {a,b} 300 with a single 'z' in the middle (splits the string)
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

    if (mode == "edge") {
        switch ((int)seed) {
            case 1: cout << "a\n"; break;
            case 2: cout << "aba\n"; break;
            case 3: cout << "abaabab\n"; break;
            case 4: cout << "aababbaa\n"; break;
            case 5: cout << string(300, 'q') << '\n'; break;
            case 6: cout << "abcdefghij\n"; break;
            case 7: {
                string s;
                for (int i = 0; i < 300; ++i) s += char('a' + (i & 1));
                cout << s << '\n';
                break;
            }
            case 8: cout << fibonacci_word(233) << '\n'; break;
            case 9: cout << thue_morse(256) << '\n'; break;
            case 10: {
                string s;
                for (int i = 0; i < 300; ++i) s += char('a' + rng() % 2);
                s[150] = 'z';
                cout << s << '\n';
                break;
            }
            default: return 3;
        }
        return 0;
    }

    if (mode == "max") {
        const int n = 100000;
        string s;
        switch ((int)(seed % 6)) {
            case 0:
                for (int i = 0; i < n; ++i) s += char('a' + rng() % 26);
                break;
            case 1:
                for (int i = 0; i < n; ++i) s += char('a' + rng() % 2);
                break;
            case 2: s = string(n, 'a'); break;
            case 3:
                for (int i = 0; i < n; ++i) s += char('a' + (i % 3));
                break;
            case 4: s = fibonacci_word(n); break;
            case 5: s = thue_morse(n); break;
        }
        cout << s << '\n';
        return 0;
    }

    int alphabet = 1 + (int)(rng() % 3);
    int n = 1 + (int)(rng() % 60);
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + rng() % alphabet);
    cout << s << '\n';
    return 0;
}
