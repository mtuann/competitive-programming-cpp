// Template: Hirschberg's algorithm: one LCS in O(nm) time and O(n + m) memory.
// Signal: an LCS (or an optimal alignment) must be printed, but the full (n + 1) x (m + 1) table
//   does not fit in memory (n = m = 50 000: 10^10 bytes).
// Idea: split a in half at mid; one forward pass gives the LCS lengths of a[0..mid) with every prefix of b,
//   one backward pass the lengths of a[mid..n) with every suffix of b; the best split k of b maximizes
//   F[k] + B[m - k] (B indexed by suffix length); recurse on (a[0..mid), b[0..k)) and (a[mid..n), b[k..m)).
// Assumes: 0-based std::string a and b; sub-problems are half-open index ranges [a0, a1) x [b0, b1) of the
//   original strings (no copies); rows are indexed by prefix length 0..(b1 - b0).
// Exposes: lcs_row(a, a0, a1, b, b0, b1, reversed) -> row of LCS lengths; hirschberg_lcs(a, b) -> one LCS.
// Complexity: O(nm) time (at most about 2nm cell updates), O(n + m) memory, recursion depth ceil(log2 n).
// Main trap: picking the split k from F alone (or from F[k] + B[k + 1]); copying substrings at every level.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/sequence-alignment-lcs-edit-distance/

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
    cout << hirschberg_lcs("XMJYAUZ", "MZJAWXU") << '\n';  // MJAU (first split: XMJ | YAUZ, k = 3)
    return 0;
}
