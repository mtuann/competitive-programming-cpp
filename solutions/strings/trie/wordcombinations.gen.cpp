// Test generator for CSES 1731 Word Combinations (1 <= n <= 5000, 1 <= k <= 1e5, total length of
// the words <= 1e6, words distinct, letters a-z). Prints s, then k, then the k words.
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  s of length 1..12 over "ab" (or "abc"), 1..6 distinct words of length 1..4 over the same
//          letters, often cut from s so that segmentations exist
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5000; shape by seed % 3: 0 s = a^5000 with the words a, aa, ..., a^1413 (total length
//          998 991: every walk goes deep, every node is a word); 1 random "ab" s, 1e5 distinct
//          words of length 1..19, cut from s while new pieces appear, else random (many matches);
//          2 random a-z s, 1e5 distinct random words of length 10 (a trie of about 1e6 nodes: the
//          memory bound)
// Edge cases:
//   1. n = 1, the word matches (1)          2. n = 1, no word matches (0)
//   3. no segmentation exists (0)           4. a word longer than s (0)
//   5. the only word is s itself (1)        6. the sample: ababc / ab abab c cb (2)
//   7. s = a^80 with a, aa (Fibonacci F(81) > 1e9+7: the answer must be taken modulo)
//   8. words that are prefixes of each other: a, ab, abc, abcd on abcdabcd (a walk meets several ends)
//   9. a dead end deep in the trie: s = aaab, words aaaa, b, a (the walk from 0 stops at the b)
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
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

void print(const string &s, const vector<string> &ws) {
    cout << s << '\n' << ws.size() << '\n';
    for (auto &w : ws) cout << w << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print("a", {"a"}); return true;
        case 2: print("a", {"b"}); return true;
        case 3: print("abba", {"ab", "aa", "b"}); return true;
        case 4: print("ab", {"aba"}); return true;
        case 5: print("abcab", {"abcab"}); return true;
        case 6: print("ababc", {"ab", "abab", "c", "cb"}); return true;
        case 7: print(string(80, 'a'), {"a", "aa"}); return true;
        case 8: print("abcdabcd", {"a", "ab", "abc", "abcd", "b", "cd", "d", "bcd"}); return true;
        case 9: print("aaab", {"aaaa", "b", "a"}); return true;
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
        const int N = 5000, K = 100000;
        int shape = (int)(seed % 3);
        vector<string> ws;
        string s;
        if (shape == 0) {
            s = string(N, 'a');
            long long total = 0;
            for (int len = 1; total + len <= 1000000 && len <= N; ++len) ws.push_back(string(len, 'a')), total += len;
        } else if (shape == 1) {
            s = word(N, 2);
            set<string> seen;
            while ((int)ws.size() < K) {
                int len = (int)rnd(1, 19), at = (int)rnd(0, N - len);
                string w = s.substr(at, len);
                if (seen.insert(w).second) ws.push_back(w);
                else {  // a repeated short piece: add a random long word instead
                    string r = word((int)rnd(15, 19), 2);
                    if (seen.insert(r).second) ws.push_back(r);
                }
            }
        } else {
            s = word(N, 26);
            set<string> seen;
            while ((int)ws.size() < K) {
                string w = word(10, 26);
                if (seen.insert(w).second) ws.push_back(w);
            }
        }
        print(s, ws);
        return 0;
    }
    int sigma = (int)rnd(2, 3);
    string s = word((int)rnd(1, 12), sigma);
    set<string> seen;
    vector<string> ws;
    int k = (int)rnd(1, 6);
    for (int tries = 0; (int)ws.size() < k && tries < 100; ++tries) {
        string w;
        if (rnd(0, 1) == 0) {
            int len = (int)rnd(1, min<long long>(4, s.size()));
            w = s.substr(rnd(0, s.size() - len), len);
        } else w = word((int)rnd(1, 4), sigma);
        if (seen.insert(w).second) ws.push_back(w);
    }
    print(s, ws);
    return 0;
}
