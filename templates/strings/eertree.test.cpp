// Stress test: the Eertree against brute force on random small strings over 1-3 letters.
// Checks the distinct-palindrome count per prefix, the longest palindromic suffix per prefix,
// the number of palindromes ending at each position (link depth), the occurrence counts after
// the push down the suffix links, and the structural invariants (node count <= n + 2,
// len[link[v]] < len[v], every node is a palindrome of s, first_pos is a real occurrence).
#define main template_demo_main
#include "eertree.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

bool is_pal(const string &t) {
    for (int i = 0, j = (int)t.size() - 1; i < j; ++i, --j)
        if (t[i] != t[j]) return false;
    return true;
}

vector<int> brute_prefix_distinct(const string &s) {
    int n = (int)s.size();
    set<string> seen;
    vector<int> ans;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j <= i; ++j) {
            string t = s.substr(j, i - j + 1);
            if (is_pal(t)) seen.insert(t);
        }
        ans.push_back((int)seen.size());
    }
    return ans;
}

vector<int> brute_prefix_longest(const string &s) {
    int n = (int)s.size();
    vector<int> ans;
    for (int i = 0; i < n; ++i) {
        int best = 0;
        for (int j = 0; j <= i; ++j)
            if (is_pal(s.substr(j, i - j + 1))) {
                best = i - j + 1;
                break;
            }
        ans.push_back(best);
    }
    return ans;
}

vector<int> brute_prefix_suffix_counts(const string &s) {
    int n = (int)s.size();
    vector<int> ans;
    for (int i = 0; i < n; ++i) {
        int c = 0;
        for (int j = 0; j <= i; ++j)
            if (is_pal(s.substr(j, i - j + 1))) ++c;
        ans.push_back(c);
    }
    return ans;
}

map<string, long long> brute_occurrences(const string &s) {
    map<string, long long> cnt;
    int n = (int)s.size();
    for (int i = 0; i < n; ++i)
        for (int j = i; j < n; ++j) {
            string t = s.substr(i, j - i + 1);
            if (is_pal(t)) ++cnt[t];
        }
    return cnt;
}

string palindrome_of(const Eertree &e, int v) {
    return e.s.substr(e.tree[v].first_pos - e.tree[v].len + 1, e.tree[v].len);
}

void check(const string &s) {
    Eertree e;
    vector<int> got_distinct = e.prefix_distinct_counts(s);
    assert(got_distinct == brute_prefix_distinct(s));

    Eertree f;
    vector<int> got_counts = f.prefix_suffix_counts(s);
    assert(got_counts == brute_prefix_suffix_counts(s));

    Eertree g;
    vector<int> longest;
    for (char c : s) {
        g.add_char(c);
        longest.push_back(g.longest_suffix_length());
    }
    assert(longest == brute_prefix_longest(s));

    // structure
    int m = (int)g.tree.size();
    assert(m <= (int)s.size() + 2);
    map<string, long long> want = brute_occurrences(s);
    assert((int)want.size() == m - 2);
    vector<long long> occ = g.occurrences();
    set<string> seen;
    for (int v = 2; v < m; ++v) {
        assert(g.tree[g.tree[v].link].len < g.tree[v].len);
        string t = palindrome_of(g, v);
        assert((int)t.size() == g.tree[v].len);
        assert(is_pal(t));
        assert(seen.insert(t).second);
        assert(occ[v] == want[t]);
        // depth = number of palindromic suffixes of t, itself included
        int d = 0;
        for (int i = 0; i < (int)t.size(); ++i)
            if (is_pal(t.substr(i))) ++d;
        assert(g.tree[v].depth == d);
    }
}

int main() {
    check("");
    check("a");
    check("aa");
    check("aba");
    check("abaabab");
    check("abacaba");
    check("aababbaa");  // the last append creates no new node
    check(string(12, 'z'));

    // the two extremes of the node count
    {
        Eertree e;
        e.build(string(30, 'c'));
        assert(e.distinct_palindrome_count() == 30);  // c, cc, ..., c^30
        Eertree f;
        string all;
        for (int i = 0; i < 26; ++i) all += char('a' + i);
        f.build(all);
        assert(f.distinct_palindrome_count() == 26);  // only the single letters
    }

    mt19937_64 rng(20261203);
    for (int round = 0; round < 400; ++round) {
        int alphabet = 1 + (int)(rng() % 3);
        int n = 1 + (int)(rng() % 14);
        string s;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % alphabet);
        check(s);
    }

    // a large run must stay linear: 2e5 characters, node count bounded by n + 2
    {
        string s;
        for (int i = 0; i < 200000; ++i) s += char('a' + rng() % 2);
        Eertree e;
        e.build(s);
        assert((int)e.tree.size() <= (int)s.size() + 2);
        vector<long long> occ = e.occurrences();
        long long total = 0;
        for (int v = 2; v < (int)e.tree.size(); ++v) total += occ[v];
        // every palindromic substring occurrence is counted exactly once
        long long direct = 0;
        for (int v = 0; v < (int)e.tree.size(); ++v) direct += e.tree[v].occ;
        assert(direct == (long long)s.size());
        assert(total > 0);
    }

    cout << "eertree: all tests passed\n";
    return 0;
}
