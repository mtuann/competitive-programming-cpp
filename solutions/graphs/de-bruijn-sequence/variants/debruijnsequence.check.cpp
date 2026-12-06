// Checker for CSES 1692 De Bruijn Sequence: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Any minimum-length string is accepted: the output must be one token of 0s and 1s of length exactly 2^n + n - 1
// in which all 2^n windows of length n are different (so each n-bit string occurs exactly once). When <brute-out>
// is not empty, it must pass the same test (a check on the brute force). Works for max tests too.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

static bool valid(int n, const string &s, string &why) {
    size_t want = (size_t(1) << n) + n - 1;
    if (s.size() != want) { why = "length " + to_string(s.size()) + ", expected " + to_string(want); return false; }
    vector<char> seen(size_t(1) << n, 0);
    int w = 0, mask = (1 << n) - 1;
    for (size_t i = 0; i < s.size(); ++i) {
        if (s[i] != '0' && s[i] != '1') { why = "character other than 0/1 at position " + to_string(i); return false; }
        w = ((w << 1) | (s[i] - '0')) & mask;
        if (i + 1 >= size_t(n)) {
            if (seen[w]) { why = "window starting at " + to_string(i + 1 - n) + " occurs twice"; return false; }
            seen[w] = 1;
        }
    }
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) { cerr << "usage: check <in> <sol-out> <brute-out>\n"; return 2; }
    ifstream in(argv[1]), out(argv[2]), ans(argv[3]);
    int n;
    in >> n;
    string s, extra, why;
    if (!(out >> s)) { cerr << "empty output\n"; return 1; }
    if (out >> extra) { cerr << "extra tokens after the sequence\n"; return 1; }
    if (!valid(n, s, why)) { cerr << "solution: " << why << '\n'; return 1; }
    string b;
    if (ans >> b && !valid(n, b, why)) { cerr << "brute force: " << why << '\n'; return 1; }
    return 0;
}
