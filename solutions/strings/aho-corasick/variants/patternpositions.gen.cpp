// Test generator for CSES 2104 Pattern Positions (n <= 1e5, k <= 5e5, total pattern length <= 5e5, a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints the text, k, then k patterns.
//   small  text of length 1..12 over "ab" or "abc", 1..6 patterns of length 1..4; about half are cut
//          from the text (so they occur, often overlapping or nested), some repeat an earlier pattern,
//          some are longer than the text
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 4: 0 random a-z text with k = 5e5 one-letter patterns (many
//          duplicates); 1 text a^n with patterns a, aa, ..., a^999 (total 499500: long failure
//          chains, every node visited through links); 2 random "ab" text with patterns of length 5..15
//          cut from it or random (total ~5e5); 3 text a^n with one pattern a^500000 (longer than the
//          text, 5e5 trie nodes)
// Edge cases:
//   1. n = 1, the pattern is the text           2. a pattern longer than the text
//   3. the same pattern twice (both answers)     4. text ba, patterns ba and a: a is never the current
//                                                    state, it is found only through the failure link
//   5. he, she, his, hers in ushers (worked example: she and he end at the same position)
//   6. nested patterns a, aa, aaa, aaaa in aaaaa (out chains; counts 5 4 3 2)
//   7. a pattern at the very end only, and one equal to the whole text
//   8. nothing occurs: text aaaa, patterns b, ab, ba
//   9. the official sample (aybabtu)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string word(int len, int sigma) {
    string w(len, 'a');
    for (auto &c : w) c = char('a' + rnd(0, sigma - 1));
    return w;
}

void print(const string &t, const vector<string> &ps) {
    cout << t << '\n' << ps.size() << '\n';
    for (auto &p : ps) cout << p << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print("a", {"a"}); return true;
        case 2: print("ab", {"abc", "b"}); return true;
        case 3: print("abab", {"ab", "ab", "ba"}); return true;
        case 4: print("ba", {"ba", "a"}); return true;
        case 5: print("ushers", {"he", "she", "his", "hers"}); return true;
        case 6: print("aaaaa", {"a", "aa", "aaa", "aaaa"}); return true;
        case 7: print("abcabd", {"abd", "abcabd", "bd", "d"}); return true;
        case 8: print("aaaa", {"b", "ab", "ba"}); return true;
        case 9: print("aybabtu", {"bab", "abc", "ayba", "a"}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000, TOTAL = 500000;
        int shape = (int)(seed % 4);
        vector<string> ps;
        if (shape == 0) {
            for (int i = 0; i < TOTAL; ++i) ps.push_back(string(1, char('a' + rnd(0, 25))));
            print(word(N, 26), ps);
        } else if (shape == 1) {
            for (int len = 1; len <= 999; ++len) ps.push_back(string(len, 'a'));
            print(string(N, 'a'), ps);
        } else if (shape == 2) {
            string t = word(N, 2);
            long long used = 0;
            while (true) {
                int len = (int)rnd(5, 15);
                if (used + len > TOTAL) break;
                used += len;
                ps.push_back(rnd(0, 1) ? t.substr(rnd(0, N - len), len) : word(len, 2));
            }
            print(t, ps);
        } else {
            print(string(N, 'a'), {string(TOTAL, 'a')});
        }
        return 0;
    }
    int sigma = (int)rnd(2, 3);
    string t = word((int)rnd(1, 12), sigma);
    int k = (int)rnd(1, 6);
    vector<string> ps;
    for (int i = 0; i < k; ++i) {
        int r = (int)rnd(0, 9);
        if (r < 5) {  // a piece of the text: it occurs
            int len = (int)rnd(1, min<long long>(4, t.size()));
            ps.push_back(t.substr(rnd(0, t.size() - len), len));
        } else if (r < 7 && !ps.empty()) ps.push_back(ps[rnd(0, ps.size() - 1)]);  // a duplicate
        else if (r < 8) ps.push_back(word((int)t.size() + 1, sigma));                // longer than the text
        else ps.push_back(word((int)rnd(1, 4), sigma));
    }
    print(t, ps);
    return 0;
}
