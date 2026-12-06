// Checker for EDPC F LCS: ./check <in> <sol-out> <brute-out>. Accepts any common subsequence of s and t whose
// length equals the LCS length, computed here with a two-row DP (so max tests, where <brute-out> is empty,
// are checked too). When the brute output is present, its length must agree as well.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

bool is_subseq(const string &x, const string &y) {
    size_t p = 0;
    for (char c : y)
        if (p < x.size() && x[p] == c) ++p;
    return p == x.size();
}

int lcs_length(const string &a, const string &b) {
    vector<int> prev(b.size() + 1, 0), cur(b.size() + 1, 0);
    for (size_t i = 1; i <= a.size(); ++i) {
        for (size_t j = 1; j <= b.size(); ++j)
            cur[j] = a[i - 1] == b[j - 1] ? prev[j - 1] + 1 : max(prev[j], cur[j - 1]);
        swap(prev, cur);
    }
    return prev[b.size()];
}

int main(int argc, char **argv) {
    if (argc < 4) { cerr << "usage: check <in> <sol-out> <brute-out>\n"; return 2; }
    ifstream in(argv[1]), sol(argv[2]), br(argv[3]);
    string s, t, got, ref;
    in >> s >> t;
    sol >> got;  // an empty answer leaves got empty
    string extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    bool have_ref = static_cast<bool>(br >> ref);
    int L = lcs_length(s, t);
    if (!is_subseq(got, s) || !is_subseq(got, t)) { cout << "rejected: not a common subsequence: " << got << '\n'; return 1; }
    if ((int)got.size() != L) { cout << "rejected: length " << got.size() << ", expected " << L << '\n'; return 1; }
    if (have_ref && (int)ref.size() != L) { cout << "rejected: brute length " << ref.size() << " != " << L << '\n'; return 1; }
    return 0;
}
