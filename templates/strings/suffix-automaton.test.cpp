// Stress test: the suffix automaton against brute force on random small strings.
//   - distinct_substrings() vs a set of all substrings;
//   - find() vs "is it a substring?" and occurrences() vs a naive occurrence count;
//   - longest_common_substring() vs the O(n * m) common-substring DP;
//   - the size bounds: at most 2n - 1 states and 3n - 4 transitions for n >= 3;
//   - the state invariant: every substring lands in a class whose length interval contains it.
#define main template_demo_main
#include "suffix-automaton.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

static long long brute_distinct(const string &s) {
    set<string> seen;
    for (int i = 0; i < (int)s.size(); ++i)
        for (int j = i + 1; j <= (int)s.size(); ++j) seen.insert(s.substr(i, j - i));
    return (long long)seen.size();
}

static long long brute_occurrences(const string &s, const string &p) {
    long long c = 0;
    if (p.empty() || p.size() > s.size()) return 0;
    for (size_t i = 0; i + p.size() <= s.size(); ++i)
        if (s.compare(i, p.size(), p) == 0) ++c;
    return c;
}

static int brute_lcs(const string &a, const string &b) {
    int best = 0;
    vector<vector<int>> dp(a.size() + 1, vector<int>(b.size() + 1, 0));
    for (size_t i = 1; i <= a.size(); ++i)
        for (size_t j = 1; j <= b.size(); ++j)
            if (a[i - 1] == b[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
                best = max(best, dp[i][j]);
            }
    return best;
}

static string random_string(mt19937 &rng, int n, int sigma) {
    string s;
    for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
    return s;
}

int main() {
    // The worked example of the topic page: s = abaabb.
    {
        SuffixAutomaton sam;
        sam.build("abaabb");
        assert(sam.distinct_substrings() == 16);
        assert((int)sam.st.size() == 8);  // root + 6 prefix states + 1 clone
        vector<long long> occ = sam.occurrences();
        assert(occ[sam.find("a")] == 3);
        assert(occ[sam.find("b")] == 3);
        assert(occ[sam.find("ab")] == 2);
        assert(occ[sam.find("abb")] == 1);
        assert(sam.find("ba") == sam.find("aba"));  // same endpos class {3}
        assert(sam.find("bab") == -1);
        assert(sam.longest_common_substring("xxabaabyy") == 5);  // "abaab"
    }

    // Edge cases: empty string, one character, all equal.
    {
        SuffixAutomaton empty_sam;
        empty_sam.build("");
        assert(empty_sam.distinct_substrings() == 0);
        assert(empty_sam.st.size() == 1);
        assert(empty_sam.longest_common_substring("abc") == 0);

        SuffixAutomaton one;
        one.build("z");
        assert(one.distinct_substrings() == 1);
        assert(one.occurrences()[one.find("z")] == 1);

        SuffixAutomaton equal_sam;
        equal_sam.build(string(12, 'a'));
        assert(equal_sam.distinct_substrings() == 12);
        assert((int)equal_sam.st.size() == 13);  // no clone is ever created
        assert(equal_sam.occurrences()[equal_sam.find("aaa")] == 10);
    }

    mt19937 rng(20261203);
    for (int round = 0; round < 400; ++round) {
        int sigma = 1 + (int)(rng() % 3);
        int n = (int)(rng() % 13);
        string s = random_string(rng, n, sigma);
        SuffixAutomaton sam;
        sam.build(s);

        assert(sam.distinct_substrings() == brute_distinct(s));
        if (n >= 3) {
            assert((int)sam.st.size() <= 2 * n - 1);
            long long edges = 0;
            for (const SuffixAutomaton::State &v : sam.st)
                for (int c = 0; c < 26; ++c) edges += v.next[c] != -1;
            assert(edges <= 3LL * n - 4);
        }

        vector<long long> occ = sam.occurrences();
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j <= n; ++j) {
                string p = s.substr(i, j - i);
                int v = sam.find(p);
                assert(v > 0);
                // the class of p holds exactly the lengths (len[link[v]], len[v]]
                assert(sam.st[sam.st[v].link].len < (int)p.size());
                assert((int)p.size() <= sam.st[v].len);
                assert(occ[v] == brute_occurrences(s, p));
            }
        // a few non-substrings
        for (int t = 0; t < 5; ++t) {
            string p = random_string(rng, 1 + (int)(rng() % 4), sigma);
            if (s.find(p) == string::npos) assert(sam.find(p) == -1);
        }

        string other = random_string(rng, (int)(rng() % 13), sigma);
        assert(sam.longest_common_substring(other) == brute_lcs(s, other));
    }

    cout << "suffix-automaton: ok\n";
    return 0;
}
