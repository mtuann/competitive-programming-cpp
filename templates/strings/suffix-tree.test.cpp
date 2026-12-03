// Stress test: the suffix tree (Ukkonen) against brute force.
//   - structure: every leaf spells one suffix of text + '{', there are exactly n = m + 1 leaves, every
//     internal node other than the root has at least two children, at most 2n nodes, the edges out of
//     one node start with different characters, and every internal node's suffix link spells its string
//     without the first character;
//   - queries: for every substring (and random non-substrings) locate / first_position / count agree with a
//     naive scan, distinct_substrings() with a set of substrings, suffix_array() with sorting the suffixes;
//   - separator texts (s1 + '|' + s2): structure and leaf count still hold;
//   - large inputs (a^n, (ab)^n, Fibonacci words, random over 2 and 26 letters, n = 2 * 10^5): the suffix
//     array against a prefix-doubling suffix array, distinct substrings against Kasai's LCP formula.
#define main template_demo_main
#include "suffix-tree.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

string label(const SuffixTree &st, int v) {  // the string spelled from the root to the bottom of v
    string out;
    vector<int> path;
    for (int u = v; u != 0; u = st.t[u].par) path.push_back(u);
    for (int k = (int)path.size() - 1; k >= 0; --k) out += st.s.substr(st.t[path[k]].l, st.t[path[k]].len());
    return out;
}

void check_structure(const SuffixTree &st) {
    int nodes = (int)st.t.size(), leaf_count = 0;
    assert(nodes <= 2 * st.n);
    set<string> suffixes;
    for (int i = 0; i < st.n; ++i) suffixes.insert(st.s.substr(i));
    for (int v = 1; v < nodes; ++v) {
        assert(st.t[v].len() > 0);
        assert(st.t[st.t[v].par].next[SuffixTree::code(st.s[st.t[v].l])] == v);
        string lab = label(st, v);
        assert((int)lab.size() == st.depth[v]);
        int children = 0;
        for (int c = 0; c < SuffixTree::SIGMA; ++c) children += st.t[v].next[c] != -1;
        if (st.is_leaf(v)) {
            ++leaf_count;
            assert(children == 0);
            assert(suffixes.count(lab));
            assert(lab == st.s.substr(st.n - st.depth[v]));
        } else {
            assert(children >= 2);
            int link = st.t[v].link;
            assert(link != -1);
            assert(label(st, link) == lab.substr(1));
        }
    }
    assert(leaf_count == st.n);
}

void check_queries(const SuffixTree &st, const string &text, mt19937_64 &rng) {
    int m = (int)text.size();
    set<string> subs;
    for (int i = 0; i < m; ++i)
        for (int len = 1; i + len <= m; ++len) subs.insert(text.substr(i, len));
    assert(st.distinct_substrings() == (long long)subs.size());
    auto naive = [&](const string &p, int &firstpos, int &cnt) {
        firstpos = -1, cnt = 0;
        for (int i = 0; i + (int)p.size() <= m; ++i)
            if (text.compare(i, p.size(), p) == 0) {
                if (firstpos == -1) firstpos = i;
                ++cnt;
            }
    };
    for (const string &p : subs) {
        int f, c;
        naive(p, f, c);
        assert(st.locate(p) != -1);
        assert(st.first_position(p) == f);
        assert(st.count(p) == c);
    }
    for (int it = 0; it < 50; ++it) {
        string p;
        int len = 1 + rng() % 6;
        for (int k = 0; k < len; ++k) p += char('a' + rng() % 4);
        int f, c;
        naive(p, f, c);
        assert(st.first_position(p) == f);
        assert(st.count(p) == c);
    }
    vector<int> sa(m);
    for (int i = 0; i < m; ++i) sa[i] = i;
    sort(sa.begin(), sa.end(), [&](int a, int b) { return text.substr(a) < text.substr(b); });
    assert(st.suffix_array() == sa);
}

vector<int> doubling_sa(const string &s) {
    int n = (int)s.size();
    vector<int> sa(n), rank(n), tmp(n);
    for (int i = 0; i < n; ++i) sa[i] = i, rank[i] = s[i];
    for (int k = 1;; k <<= 1) {
        auto key = [&](int i) { return make_pair(rank[i], i + k < n ? rank[i + k] : -1); };
        sort(sa.begin(), sa.end(), [&](int a, int b) { return key(a) < key(b); });
        tmp[sa[0]] = 0;
        for (int i = 1; i < n; ++i) tmp[sa[i]] = tmp[sa[i - 1]] + (key(sa[i - 1]) < key(sa[i]));
        rank = tmp;
        if (rank[sa[n - 1]] == n - 1) break;
    }
    return sa;
}

long long kasai_distinct(const string &s, const vector<int> &sa) {
    int n = (int)s.size();
    vector<int> rank(n);
    for (int i = 0; i < n; ++i) rank[sa[i]] = i;
    long long total = (long long)n * (n + 1) / 2;
    for (int i = 0, h = 0; i < n; ++i) {
        if (rank[i] == 0) {
            h = 0;
            continue;
        }
        int j = sa[rank[i] - 1];
        while (i + h < n && j + h < n && s[i + h] == s[j + h]) ++h;
        total -= h;
        if (h) --h;
    }
    return total;
}

int main() {
    mt19937_64 rng(2026);

    {  // the page's worked example
        SuffixTree st;
        st.build("abab");
        assert(st.t.size() == 8);
        assert(st.first_position("ba") == 1 && st.count("ab") == 2 && st.count("b") == 2);
        assert(st.distinct_substrings() == 7);
        assert((st.suffix_array() == vector<int>{2, 0, 3, 1}));
        check_structure(st);
    }
    {  // the CSES sample
        SuffixTree st;
        st.build("aybabtu");
        assert(st.first_position("bab") == 2 && st.first_position("abc") == -1 && st.first_position("a") == 0);
    }
    {  // empty text and one letter
        SuffixTree st;
        st.build("");
        assert(st.t.size() == 2 && st.distinct_substrings() == 0 && st.first_position("a") == -1);
        st.build("z");
        check_structure(st);
        assert(st.count("z") == 1 && st.distinct_substrings() == 1);
    }

    for (int it = 0; it < 3000; ++it) {
        int sigma = it % 3 == 0 ? 1 : it % 3 == 1 ? 2 : 1 + rng() % 26;
        int m = rng() % 30;
        string text;
        for (int i = 0; i < m; ++i) text += char('a' + rng() % sigma);
        SuffixTree st;
        st.build(text);
        check_structure(st);
        check_queries(st, text, rng);
    }

    for (int it = 0; it < 500; ++it) {  // two texts glued by the separator
        string a, b;
        int la = 1 + rng() % 12, lb = 1 + rng() % 12;
        for (int i = 0; i < la; ++i) a += char('a' + rng() % 3);
        for (int i = 0; i < lb; ++i) b += char('a' + rng() % 3);
        SuffixTree st;
        st.build(a + "|" + b);
        check_structure(st);
        assert(st.count(a) >= 1 && st.count(b) >= 1);
    }

    vector<string> big;
    const int N = 200000;
    big.push_back(string(N, 'a'));
    {
        string ab;
        while ((int)ab.size() < N) ab += "ab";
        big.push_back(ab);
        string f0 = "a", f1 = "ab";
        while ((int)f1.size() < N) {
            string f2 = f1 + f0;
            f0 = f1;
            f1 = f2;
        }
        big.push_back(f1.substr(0, N));
        for (int sigma : {2, 26}) {
            string r;
            for (int i = 0; i < N; ++i) r += char('a' + rng() % sigma);
            big.push_back(r);
        }
    }
    for (const string &text : big) {
        SuffixTree st;
        st.build(text);
        assert((int)st.t.size() <= 2 * st.n);
        vector<int> sa = doubling_sa(text);
        assert(st.suffix_array() == sa);
        assert(st.distinct_substrings() == kasai_distinct(text, sa));
        assert(st.leaves[0] == (int)text.size() && st.first[0] == 0);
    }
    cout << "suffix-tree: all tests passed\n";
    return 0;
}
