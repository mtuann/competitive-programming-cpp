// Checker for Cheese, If You Please: ./check <in> <solution-out> <brute-out>.
// The answer is the optimum rounded to the nearest penny: one number with exactly two decimals, within half a
// penny of the exact optimum printed by the brute force (6 decimals; the official .out has 2, which also works).
// A value that lies exactly on a half penny may be rounded either way. On max tests <brute-out> is empty:
// only the format and the sign are checked.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <string>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream sol(argv[2]), ref(argv[3]);
    string got, extra;
    if (!(sol >> got)) { fprintf(stderr, "empty output\n"); return 1; }
    if (sol >> extra) { fprintf(stderr, "extra token %s\n", extra.c_str()); return 1; }
    size_t dot = got.find('.');
    if (dot == string::npos || got.size() - dot - 1 != 2 || got[0] == '-') {
        fprintf(stderr, "bad format: %s (want a non-negative number with two decimals)\n", got.c_str());
        return 1;
    }
    double g = atof(got.c_str());
    string want;
    if (!(ref >> want)) return 0;              // max test: no reference
    double w = atof(want.c_str());
    if (fabs(g - w) > 0.005 + 1e-6) {
        fprintf(stderr, "got %s, exact optimum %s\n", got.c_str(), want.c_str());
        return 1;
    }
    return 0;
}
