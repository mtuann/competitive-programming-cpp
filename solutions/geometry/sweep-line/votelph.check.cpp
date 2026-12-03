// Checker for VNOJ VOTELPH (Ba Na): the statement accepts any answer within 1e-2 of the jury's.
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// With a brute output: Q numbers, each with at least 2 digits after the decimal point and within
// 1e-2 of the brute force. Without one (max tests): only the count and the format are checked.
#include <cmath>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int fail(const string &why) {
    cerr << "WRONG: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]), bo(argv[3]);
    int n, q;
    in >> n >> q;
    vector<double> got(q);
    for (int i = 0; i < q; ++i) {
        string s;
        if (!(so >> s)) return fail("too few numbers");
        size_t dot = s.find('.');
        if (dot == string::npos || s.size() - dot - 1 < 2) return fail("fewer than 2 decimals: " + s);
        got[i] = stod(s);
    }
    string extra;
    if (so >> extra) return fail("extra output");
    double want;
    if (!(bo >> want)) return 0;  // max test: no reference answer
    for (int i = 0; i < q; ++i) {
        if (i > 0 && !(bo >> want)) return fail("brute output too short");
        if (fabs(got[i] - want) > 1e-2) return fail("query " + to_string(i + 1) + ": " + to_string(got[i]) + " vs " + to_string(want));
    }
    return 0;
}
