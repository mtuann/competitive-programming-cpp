// Problem: LCS (Educational DP Contest F), second route: Hirschberg's linear-space reconstruction
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/dp/tasks/dp_f
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/sequence-alignment-lcs-edit-distance/lcs/
// Idea: templates/dp/hirschberg-lcs.cpp unchanged: split s in half; a forward pass gives the LCS lengths of the
//   top half with every prefix of t, a backward pass those of the bottom half with every suffix of t; the best
//   split k of t maximizes F[k] + B[|t| - k]; recurse on both halves. Any longest common subsequence is accepted.
// Complexity: O(nm) time (about 2nm cell updates), O(n + m) memory, recursion depth ceil(log2 n). At
//   |s|, |t| <= 3000 the full table also fits; this route is for strings whose table does not.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

// reversed == false: row[k] = LCS(a[a0..a1), b[b0..b0+k)), k = 0..len_b.
// reversed == true : row[k] = LCS(a[a0..a1), b[b1-k..b1)),  k = 0..len_b (suffixes of b).
vector<int> lcs_row(const string &a, int a0, int a1, const string &b, int b0, int b1, bool reversed) {
    int lb = b1 - b0;
    vector<int> prev(lb + 1, 0), cur(lb + 1, 0);
    for (int t = 0; t < a1 - a0; ++t) {
        char c = reversed ? a[a1 - 1 - t] : a[a0 + t];
        for (int k = 1; k <= lb; ++k) {
            char d = reversed ? b[b1 - k] : b[b0 + k - 1];
            cur[k] = c == d ? prev[k - 1] + 1 : max(prev[k], cur[k - 1]);
        }
        swap(prev, cur);
    }
    return prev;
}

void hirschberg(const string &a, int a0, int a1, const string &b, int b0, int b1, string &out) {
    if (a1 - a0 == 0 || b1 - b0 == 0) return;
    if (a1 - a0 == 1) {  // one character of a: it is in the LCS iff it occurs in b[b0..b1)
        if (find(b.begin() + b0, b.begin() + b1, a[a0]) != b.begin() + b1) out += a[a0];
        return;
    }
    int mid = (a0 + a1) / 2, lb = b1 - b0, k = 0;
    {
        vector<int> F = lcs_row(a, a0, mid, b, b0, b1, false);  // top half vs prefixes of b
        vector<int> B = lcs_row(a, mid, a1, b, b0, b1, true);   // bottom half vs suffixes of b
        for (int t = 1; t <= lb; ++t)
            if (F[t] + B[lb - t] > F[k] + B[lb - k]) k = t;      // b[b0..b0+k) goes with the top half
    }  // F and B are freed before recursing: memory stays O(n + m)
    hirschberg(a, a0, mid, b, b0, b0 + k, out);
    hirschberg(a, mid, a1, b, b0 + k, b1, out);
}

string hirschberg_lcs(const string &a, const string &b) {
    string out;
    hirschberg(a, 0, a.size(), b, 0, b.size(), out);
    return out;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s, t;
    cin >> s >> t;
    cout << hirschberg_lcs(s, t) << '\n';
    return 0;
}
