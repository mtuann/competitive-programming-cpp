// Test generator for Codeforces 1295C Obtain The String (T <= 100; |s|, |t| <= 1e5; total length <= 2e5; a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints T, then s and t of every test case.
//   small  T <= 5, |s| <= 6, |t| <= 8 over 1 to 3 letters (t sometimes uses one letter more than s)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 1, |s| = |t| = 1e5; shape by seed % 3: 0 random letters, 1 s = "aaa...ab" and t = "bbb...b" (every letter of t
//          needs a new copy, and a scan of s per letter would take 1e10 steps), 2 s = "zyx...a" repeated, t = "abc...z" repeated
// Edge cases:
//   1. s = t = one letter
//   2. t uses a letter that s does not have (-1)
//   3. the missing letter is the last letter of t
//   4. s = "a", t = "aaaaa": one append per letter
//   5. t = s: one append
//   6. s = "ab", t = "aa": the letter just used must not be used again
//   7. two tests in a row, the first impossible (state must be reset)
//   8. letters a and z
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

string random_string(int n, int sigma) {
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + rnd(0, sigma - 1));
    return s;
}

void print(const vector<pair<string, string>> &tests) {
    cout << tests.size() << '\n';
    for (const auto &[s, t] : tests) cout << s << '\n' << t << '\n';
}

bool edge(long long c) {
    switch (c) {
        case 1: print({{"a", "a"}}); return true;
        case 2: print({{"abc", "axc"}}); return true;
        case 3: print({{"abab", "abbad"}}); return true;
        case 4: print({{"a", "aaaaa"}}); return true;
        case 5: print({{"hello", "hello"}}); return true;
        case 6: print({{"ab", "aa"}}); return true;
        case 7: print({{"bca", "bd"}, {"bca", "ab"}}); return true;
        case 8: print({{"za", "azza"}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge(seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000;
        string s, t;
        if (seed % 3 == 0) {
            s = random_string(N, 26);
            t = random_string(N, 26);
        } else if (seed % 3 == 1) {
            s = string(N - 1, 'a') + 'b';
            t = string(N, 'b');
        } else {
            for (int i = 0; i < N; ++i) {
                s += char('z' - i % 26);
                t += char('a' + i % 26);
            }
        }
        print({{s, t}});
        return 0;
    }
    vector<pair<string, string>> tests;
    for (int k = rnd(1, 5); k > 0; --k) {
        int sigma = rnd(1, 3), extra = rnd(0, 4) == 0;
        tests.push_back({random_string(rnd(1, 6), sigma), random_string(rnd(1, 8), sigma + extra)});
    }
    print(tests);
    return 0;
}
