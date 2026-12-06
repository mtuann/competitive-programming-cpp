// Problem: Distinct Substrings (variant: suffix array + LCP)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2105
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-array-lcp/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-automaton/distinctsubstrings/
// Idea: every substring is a prefix of a suffix. In sorted order, the suffix sa[k] has n - sa[k] prefixes,
// and exactly lcp[k - 1] of them already appeared as prefixes of the previous suffix (the earlier suffixes
// share no longer prefix with it). So the answer is n(n+1)/2 - sum of lcp. Suffix array by prefix doubling
// with counting sort (O(n log n)), LCP by Kasai (O(n)); the build functions are those of
// solutions/strings/suffix-array-lcp/repeatingsubstring.cpp. The answer needs 64 bits (up to 5e9).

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
    long long n = static_cast<long long>(s.size());
    vector<int> sa = build_suffix_array(s);
    vector<int> lcp = build_lcp(s, sa);
    long long answer = n * (n + 1) / 2;
    for (int h : lcp) answer -= h;
    cout << answer << '\n';
    return 0;
}
