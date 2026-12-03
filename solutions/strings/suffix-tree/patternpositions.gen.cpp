// Test generator for Pattern Positions (CSES 2104).
// Limits: 1 <= n <= 10^5, 1 <= k <= 5 * 10^5, total pattern length <= 5 * 10^5, all over a-z.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  a text of length 1..12 over 1-3 letters, 1..8 patterns of length 1..6, half of them substrings
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, total pattern length 5 * 10^5; by (seed - 1) % 4: random text over 26 letters with
//          5 * 10^5 one-letter patterns; a^n with five patterns of length 10^5 (a^n, a^(n-1) b, ...);
//          random text over {a, b} with 10^5 substrings of length 5; a Fibonacci word with 10^4
//          substrings of length 50
// Edge cases:
//   1. text "a": patterns a, aa, b
//   2. the statement sample
//   3. a^20 against a^1 .. a^21
//   4. the pattern is the whole text, and the whole text plus one letter
//   5. patterns that end in the middle of an edge: abcabxabcd against ab, abc, abx, bca, d, cd, xa, abcd
//   6. a pattern longer than the text
//   7. a Fibonacci word of length 34 against all its substrings of length at most 4
//   8. (ab)^10 against ba, bab, abab, aba, bb
//   9. the first occurrence is at the very end: b^15 a against a, ba, bba, b, bbbbbbbbbbbbbbba
//  10. the 26 letters once each, against every letter and za, yz
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }
string random_text(int n, int sigma) {
    string s(n, 'a');
    for (auto &c : s) c = char('a' + rnd(0, sigma - 1));
    return s;
}
string fibonacci(int n) {
    string a = "a", b = "ab";
    while ((int)b.size() < n) {
        string c = b + a;
        a = b;
        b = c;
    }
    return b.substr(0, n);
}
void print(const string &text, const vector<string> &ps) {
    string out = text + "\n" + to_string(ps.size()) + "\n";
    for (auto &p : ps) out += p + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int id) {
    vector<string> ps;
    switch (id) {
    case 1: print("a", {"a", "aa", "b"}); return true;
    case 2: print("aybabtu", {"bab", "abc", "a"}); return true;
    case 3:
        for (int len = 1; len <= 21; ++len) ps.push_back(string(len, 'a'));
        print(string(20, 'a'), ps);
        return true;
    case 4: print("abracadabra", {"abracadabra", "abracadabraa", "bracadabra"}); return true;
    case 5: print("abcabxabcd", {"ab", "abc", "abx", "bca", "d", "cd", "xa", "abcd", "abcabxabcd"}); return true;
    case 6: print("abc", {"abcd", "abcabc", "c"}); return true;
    case 7: {
        string f = fibonacci(34);
        for (int i = 0; i < 34; ++i)
            for (int len = 1; len <= 4 && i + len <= 34; ++len) ps.push_back(f.substr(i, len));
        print(f, ps);
        return true;
    }
    case 8: {
        string t;
        for (int i = 0; i < 10; ++i) t += "ab";
        print(t, {"ba", "bab", "abab", "aba", "bb"});
        return true;
    }
    case 9: print(string(15, 'b') + "a", {"a", "ba", "bba", "b", string(15, 'b') + "a"}); return true;
    case 10: {
        string t = "abcdefghijklmnopqrstuvwxyz";
        for (char c : t) ps.push_back(string(1, c));
        ps.push_back("za");
        ps.push_back("yz");
        print(t, ps);
        return true;
    }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    string text;
    vector<string> ps;
    if (mode == "max") {
        const int N = 100000, TOTAL = 500000;
        int shape = (int)((seed - 1) % 4);  // --max 3 runs shapes 0, 1, 2
        if (shape == 0) {
            text = random_text(N, 26);
            for (int i = 0; i < TOTAL; ++i) ps.push_back(string(1, char('a' + rnd(0, 25))));
        } else if (shape == 1) {
            text = string(N, 'a');
            ps = {string(N, 'a'), string(N - 1, 'a') + "b", "b" + string(N - 1, 'a'), string(N, 'a'), string(N / 2, 'a') + "b" + string(N / 2 - 1, 'a')};
        } else if (shape == 2) {
            text = random_text(N, 2);
            for (int i = 0; i < TOTAL / 5; ++i) {
                int s = rnd(0, N - 5);
                ps.push_back(rnd(0, 3) ? text.substr(s, 5) : random_text(5, 2));
            }
        } else {
            text = fibonacci(N);
            for (int i = 0; i < 10000; ++i) ps.push_back(text.substr(rnd(0, N - 50), 50));
        }
    } else {
        int sigma = rnd(1, 3);
        text = random_text(rnd(1, 12), sigma);
        int k = rnd(1, 8);
        for (int i = 0; i < k; ++i) {
            int len = rnd(1, 6);
            if (rnd(0, 1) && len <= (int)text.size()) ps.push_back(text.substr(rnd(0, (int)text.size() - len), len));
            else ps.push_back(random_text(len, sigma + 1));
        }
    }
    print(text, ps);
    return 0;
}
