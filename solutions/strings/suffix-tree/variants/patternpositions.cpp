// Problem: Pattern Positions (variant: suffix array interval + range minimum of sa)
// Judge: CSES 2104
// Source URL: https://cses.fi/problemset/task/2104
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-array-lcp/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-tree/patternpositions/
// Idea: the suffixes that start with p form one interval [lo, hi) of the suffix array sa (two binary
// searches, O(|p| log n)); the first occurrence is the smallest start in it, min(sa[lo..hi)), read from a
// sparse table in O(1). Answer min + 1 (1-based), or -1 for an empty interval. Suffix array by prefix
// doubling with counting sort (as in solutions/strings/bwt-fm-index/variants/countingpatterns.cpp).
// O(n log n + sum |p| log n) time, O(n log n) memory for the sparse table (about 7 MB).

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<int> suffix_array(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> sa(n), rnk(n), tmp(n), cnt(max(n, 27) + 1);
    for (int i = 0; i < n; ++i) {
        sa[i] = i;
        rnk[i] = s[i] - 'a' + 1;  // ranks 1..26, 0 stands for "past the end"
    }
    sort(sa.begin(), sa.end(), [&](int a, int b) { return rnk[a] < rnk[b]; });
    for (int len = 1;; len <<= 1) {
        auto second = [&](int i) { return i + len < n ? rnk[i + len] : 0; };
        // counting sort by the second key, then stable counting sort by the first key
        int m = max(n, 27) + 1;
        fill(cnt.begin(), cnt.end(), 0);
        for (int i = 0; i < n; ++i) cnt[second(i)]++;
        for (int i = 1; i < m; ++i) cnt[i] += cnt[i - 1];
        for (int i = n - 1; i >= 0; --i) tmp[--cnt[second(i)]] = i;
        fill(cnt.begin(), cnt.end(), 0);
        for (int i = 0; i < n; ++i) cnt[rnk[i]]++;
        for (int i = 1; i < m; ++i) cnt[i] += cnt[i - 1];
        for (int i = n - 1; i >= 0; --i) sa[--cnt[rnk[tmp[i]]]] = tmp[i];
        vector<int> nr(n);
        nr[sa[0]] = 1;
        for (int i = 1; i < n; ++i) {
            int a = sa[i - 1], b = sa[i];
            nr[b] = nr[a] + (rnk[a] != rnk[b] || second(a) != second(b));
        }
        rnk.swap(nr);
        if (rnk[sa[n - 1]] == n) break;
    }
    return sa;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string text;
    int k;
    cin >> text >> k;
    int n = static_cast<int>(text.size());
    vector<int> sa = suffix_array(text);
    // sparse table: mn[j][i] = min of sa[i .. i + 2^j)
    int levels = 1;
    while ((1 << levels) <= n) ++levels;
    vector<vector<int>> mn(levels, vector<int>(n));
    mn[0] = sa;
    for (int j = 1; j < levels; ++j)
        for (int i = 0; i + (1 << j) <= n; ++i) mn[j][i] = min(mn[j - 1][i], mn[j - 1][i + (1 << (j - 1))]);
    auto range_min = [&](int l, int r) {  // min of sa[l, r), l < r
        int j = 31 - __builtin_clz(static_cast<unsigned>(r - l));
        return min(mn[j][l], mn[j][r - (1 << j)]);
    };
    // compare the first |p| letters of suffix i with p: negative, zero or positive
    auto cmp = [&](int i, const string &p) {
        int m = static_cast<int>(p.size());
        for (int j = 0; j < m; ++j) {
            if (i + j == n) return -1;  // the suffix ended first: it is smaller
            if (text[i + j] != p[j]) return text[i + j] < p[j] ? -1 : 1;
        }
        return 0;
    };
    string p, out;
    for (int q = 0; q < k; ++q) {
        cin >> p;
        int lo = 0, hi = n;  // first index whose suffix prefix is >= p
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (cmp(sa[mid], p) < 0) lo = mid + 1; else hi = mid;
        }
        int first = lo;
        hi = n;  // first index whose suffix prefix is > p
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (cmp(sa[mid], p) <= 0) lo = mid + 1; else hi = mid;
        }
        out += (first == lo) ? string("-1") : to_string(range_min(first, lo) + 1);
        out += '\n';
    }
    cout << out;
    return 0;
}
