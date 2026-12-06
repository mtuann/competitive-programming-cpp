// Problem: Counting Patterns (variant: suffix array + two binary searches)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2103
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-array-lcp/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/bwt-fm-index/countingpatterns/
// Idea: the suffixes that start with p are consecutive in the suffix array sa (0-based). Binary search the
// first suffix whose first |p| letters are >= p and the first whose first |p| letters are > p; the answer
// is the distance between them. Suffix array by prefix doubling with counting sort, O(n log n);
// O(|p| log n) per pattern, about 8.5e6 letter comparisons for a total pattern length of 5e5.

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
        out += to_string(lo - first);
        out += '\n';
    }
    cout << out;
    return 0;
}
