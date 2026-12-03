// Problem: Counting Patterns
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2103
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/bwt-fm-index/countingpatterns/
// Idea: FM-index of the text. The rows of the sorted rotation matrix of text + '$' whose rotation starts with p form
// one interval [lo, hi); backward search reads p from its last character and narrows the interval with
// lo = C[c] + occ(c, lo), hi = C[c] + occ(c, hi). The answer is hi - lo.
// Convention: rows 0-based, row 0 starts with the sentinel; occ(c, i) = number of c in L[0, i); letters a-z are
// codes 1..26 (code 0 is the sentinel), C[c] = number of text characters (sentinel included) smaller than c.
// Complexity: O(n log n) build (prefix doubling), O(|p| * 32) per pattern with occ checkpoints every 32 rows;
// about 3.2e7 simple steps for a total pattern length of 5e5; memory a few MB.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

const int SIGMA = 27, STEP = 32;

vector<int> cyclic_suffix_array(const vector<int>& a, int sigma) {
    int n = (int)a.size();
    vector<int> p(n), c(n), pn(n), cn(n), cnt(max(sigma, n) + 1, 0);
    for (int x : a) ++cnt[x];
    for (int i = 1; i < sigma; ++i) cnt[i] += cnt[i - 1];
    for (int i = n - 1; i >= 0; --i) p[--cnt[a[i]]] = i;
    int classes = 1;
    for (int i = 0; i < n; ++i) {
        if (i > 0 && a[p[i]] != a[p[i - 1]]) ++classes;
        c[p[i]] = classes - 1;
    }
    for (int h = 1; h < n && classes < n; h <<= 1) {
        for (int i = 0; i < n; ++i) pn[i] = (p[i] - h + n) % n;
        fill(cnt.begin(), cnt.begin() + classes, 0);
        for (int i = 0; i < n; ++i) ++cnt[c[pn[i]]];
        for (int i = 1; i < classes; ++i) cnt[i] += cnt[i - 1];
        for (int i = n - 1; i >= 0; --i) p[--cnt[c[pn[i]]]] = pn[i];
        classes = 1;
        for (int i = 0; i < n; ++i) {
            if (i > 0 && (c[p[i]] != c[p[i - 1]] || c[(p[i] + h) % n] != c[(p[i - 1] + h) % n])) ++classes;
            cn[p[i]] = classes - 1;
        }
        c.swap(cn);
    }
    return p;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    int k;
    cin >> s >> k;
    int n = (int)s.size() + 1;
    vector<int> t(n, 0);
    for (int i = 0; i + 1 < n; ++i) t[i] = s[i] - 'a' + 1;
    vector<int> sa = cyclic_suffix_array(t, SIGMA);
    vector<unsigned char> L(n);
    for (int i = 0; i < n; ++i) L[i] = (unsigned char)t[(sa[i] + n - 1) % n];
    vector<int> C(SIGMA + 1, 0);
    for (int x : t) ++C[x + 1];
    for (int x = 1; x <= SIGMA; ++x) C[x] += C[x - 1];
    vector<int> occ((size_t)(n / STEP + 1) * SIGMA, 0), run(SIGMA, 0);
    for (int i = 0; i <= n; ++i) {
        if (i % STEP == 0) copy(run.begin(), run.end(), occ.begin() + (size_t)(i / STEP) * SIGMA);
        if (i < n) ++run[L[i]];
    }
    auto occ_of = [&](int x, int i) {  // number of x in L[0, i)
        int b = i / STEP, r = occ[(size_t)b * SIGMA + x];
        for (int j = b * STEP; j < i; ++j) r += L[j] == x;
        return r;
    };

    string out, p;
    while (k--) {
        cin >> p;
        int lo = 0, hi = n;
        for (int j = (int)p.size() - 1; j >= 0 && lo < hi; --j) {
            int x = p[j] - 'a' + 1;
            lo = C[x] + occ_of(x, lo);
            hi = C[x] + occ_of(x, hi);
        }
        out += to_string(hi - lo);
        out += '\n';
    }
    cout << out;
    return 0;
}
