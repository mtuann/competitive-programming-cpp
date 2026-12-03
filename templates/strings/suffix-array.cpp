// Template: suffix array (prefix doubling, O(n log n)) + LCP array (Kasai) + LCP of any two suffixes
// Signal: one static string and questions about its sorted suffixes: longest repeated substring,
//         number of distinct substrings, k-th substring, LCP of two suffixes, comparing substrings.
// Assumes: 0-based std::string, any char values ('\0' is not used: the sentinel is a value below
//          every character). sa[k] = start of the k-th smallest suffix (the empty suffix is not
//          included); rank[i] = position of suffix i in sa; lcp[k] = LCP(suffix sa[k], suffix sa[k+1])
//          for k = 0 .. n-2.
// Exposes: build_suffix_array(s), build_lcp(s, sa), and LcpQuery(s) with .sa, .rank, .lcp and
//          query(i, j) = length of the longest common prefix of suffixes i and j.
// Complexity: build_suffix_array O(n log n) time (counting sort per round, at most ceil(log2(n+1))
//             rounds), 5 int arrays; build_lcp O(n) (at most 2n character comparisons);
//             LcpQuery O(n log n) build and memory (sparse table), O(1) per query.
// Main trap: lcp is indexed by suffix-array position, not by string position; the LCP of suffixes
//            i and j is the minimum of lcp over [min(rank) .. max(rank) - 1], not lcp[rank[i]].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-array-lcp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-array-lcp/repeatingsubstring/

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

// LCP of any two suffixes = range minimum of lcp between their ranks (sparse table).
struct LcpQuery {
    int n;
    vector<int> sa, rank, lcp;
    vector<vector<int>> mn;  // mn[e][k] = min(lcp[k .. k + 2^e - 1])

    explicit LcpQuery(const string &s) : n(static_cast<int>(s.size())), sa(build_suffix_array(s)), rank(n) {
        lcp = build_lcp(s, sa);
        for (int k = 0; k < n; ++k) rank[sa[k]] = k;
        mn.push_back(lcp);
        for (int e = 1; (1 << e) <= n - 1; ++e) {
            const vector<int> &prev = mn.back();
            vector<int> cur(n - (1 << e));
            for (int k = 0; k + (1 << e) <= n - 1; ++k) cur[k] = min(prev[k], prev[k + (1 << (e - 1))]);
            mn.push_back(cur);
        }
    }

    int query(int i, int j) const {  // suffixes s[i..] and s[j..], 0 <= i, j < n
        if (i == j) return n - i;
        int a = min(rank[i], rank[j]), b = max(rank[i], rank[j]);  // min of lcp[a .. b - 1]
        int e = 31 - __builtin_clz(b - a);
        return min(mn[e][a], mn[e][b - (1 << e)]);
    }
};

int main() {
    string s = "banana";
    vector<int> sa = build_suffix_array(s);
    vector<int> lcp = build_lcp(s, sa);
    for (int x : sa) cout << x << ' ';  // 5 3 1 0 4 2
    cout << '\n';
    for (int x : lcp) cout << x << ' ';  // 1 3 0 0 2
    cout << '\n';
    cout << LcpQuery(s).query(1, 3) << '\n';  // anana vs ana: 3
    return 0;
}
