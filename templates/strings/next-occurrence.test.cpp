// Stress test: the table vs a direct scan, and is_subsequence vs trying every subset of positions.
#define main template_demo_main
#include "next-occurrence.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <set>

int main() {
    // Edge cases: empty s, empty t.
    assert(NextOccurrence("").is_subsequence("") && !NextOccurrence("").is_subsequence("a"));
    assert(NextOccurrence("abc").is_subsequence(""));
    // The table printed on the topic page: s = "abcab".
    {
        NextOccurrence p("abcab");
        int a[] = {0, 3, 3, 3, 5, 5}, b[] = {1, 1, 4, 4, 4, 5}, c[] = {2, 2, 2, 5, 5, 5};
        for (int i = 0; i <= 5; ++i) assert(p.nxt[i][0] == a[i] && p.nxt[i][1] == b[i] && p.nxt[i][2] == c[i]);
        assert(p.is_subsequence("acb") && !p.is_subsequence("cc") && p.matched("cc") == 1);
    }
    mt19937 rng(20261227);
    for (int round = 0; round < 300; ++round) {
        int n = rng() % 9;
        string s;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % 3);
        NextOccurrence table(s);
        for (int i = 0; i <= n; ++i)
            for (int k = 0; k < 26; ++k) {
                int j = i;
                while (j < n && s[j] != 'a' + k) ++j;
                assert(table.nxt[i][k] == j);
            }
        set<string> all;  // every subsequence of s
        for (int mask = 0; mask < (1 << n); ++mask) {
            string t;
            for (int i = 0; i < n; ++i)
                if (mask >> i & 1) t += s[i];
            all.insert(t);
        }
        for (int q = 0; q < 40; ++q) {
            string t;
            for (int m = rng() % 7; m > 0; --m) t += char('a' + rng() % 3);
            assert(table.is_subsequence(t) == (all.count(t) > 0));
            size_t best = 0;  // the longest prefix of t that is a subsequence
            while (best < t.size() && all.count(t.substr(0, best + 1))) ++best;
            assert(table.matched(t) == (int)best);
        }
    }
    cout << "next-occurrence: ok\n";
    return 0;
}
