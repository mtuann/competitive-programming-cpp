// Problem: Repeating Substring
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2106
// Topic: suffix array, LCP
// Idea: a substring occurs twice exactly when it is a common prefix of two suffixes, and the
// longest common prefix of two suffixes is reached by two neighbours in sorted order. Build the
// suffix array by prefix doubling (O(n log n)), the LCP array by Kasai (O(n)), and print the
// prefix of length max(lcp) of a suffix where it is reached; -1 when max(lcp) = 0.
// Same functions as templates/strings/suffix-array.cpp.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

// Sorts the cyclic shifts of s + sentinel; the sentinel is unique and smallest, so this is the
// suffix order. Round "len": c[i] = class of the first len characters of shift i (equal <=> same class).
vector<int> build_suffix_array(const string &s) {
    int n = static_cast<int>(s.size()) + 1;  // + the sentinel at position n - 1
    vector<int> p(n), c(n), pn(n), cn(n), cnt(max(257, n), 0);
    for (int i = 0; i < n; ++i) c[i] = (i < n - 1) ? static_cast<unsigned char>(s[i]) + 1 : 0;
    for (int i = 0; i < n; ++i) cnt[c[i]]++;
    for (int x = 1; x < 257; ++x) cnt[x] += cnt[x - 1];
    for (int i = n - 1; i >= 0; --i) p[--cnt[c[i]]] = i;
    cn[p[0]] = 0;
    for (int i = 1; i < n; ++i) cn[p[i]] = cn[p[i - 1]] + (c[p[i]] != c[p[i - 1]]);
    c.swap(cn);
    for (int len = 1; len < n && c[p[n - 1]] < n - 1; len <<= 1) {
        // key of shift i = (c[i], c[i + len]); p is sorted by c, so shifting every entry left by
        // len gives the order by the second half; a stable counting sort by the first half follows
        for (int i = 0; i < n; ++i) pn[i] = (p[i] - len + n) % n;
        fill(cnt.begin(), cnt.begin() + n, 0);
        for (int i = 0; i < n; ++i) cnt[c[i]]++;
        for (int x = 1; x < n; ++x) cnt[x] += cnt[x - 1];
        for (int i = n - 1; i >= 0; --i) p[--cnt[c[pn[i]]]] = pn[i];
        cn[p[0]] = 0;
        for (int i = 1; i < n; ++i) {
            int a = p[i], b = p[i - 1];
            bool differ = c[a] != c[b] || c[(a + len) % n] != c[(b + len) % n];
            cn[a] = cn[b] + differ;
        }
        c.swap(cn);
    }
    p.erase(p.begin());  // p[0] is the sentinel (the empty suffix)
    return p;
}

// Kasai: h = LCP of suffix i with the next suffix in sa; going from i to i + 1 loses at most 1.
vector<int> build_lcp(const string &s, const vector<int> &sa) {
    int n = static_cast<int>(s.size());
    vector<int> rank(n), lcp(max(0, n - 1), 0);
    for (int k = 0; k < n; ++k) rank[sa[k]] = k;
    for (int i = 0, h = 0; i < n; ++i) {
        if (rank[i] == n - 1) {
            h = 0;
            continue;
        }
        int j = sa[rank[i] + 1];
        while (i + h < n && j + h < n && s[i + h] == s[j + h]) ++h;
        lcp[rank[i]] = h;
        if (h > 0) --h;
    }
    return lcp;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    vector<int> sa = build_suffix_array(s);
    vector<int> lcp = build_lcp(s, sa);
    int best_len = 0, best_pos = -1;
    for (int k = 0; k < static_cast<int>(lcp.size()); ++k)
        if (lcp[k] > best_len) best_len = lcp[k], best_pos = sa[k];
    if (best_len == 0)
        cout << -1 << '\n';
    else
        cout << s.substr(best_pos, best_len) << '\n';
    return 0;
}
