// Checker for CSES 1726 Moving Robots: ./check <in> <sol_out> <brute_out>. The answer is an expected number of
// empty squares printed with 6 decimals; two programs may round the last digit differently, so accept
// |sol - brute| <= 1.5e-6. With an empty <brute_out> (max tests) it checks only that the output is one number
// in [0, 64] with 6 decimals.
#include <cmath>
#include <fstream>
#include <string>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream sol(argv[2]), bru(argv[3]);
    string s, extra;
    if (!(sol >> s) || (sol >> extra)) return 1;
    size_t dot = s.find('.');
    if (dot == string::npos || s.size() - dot - 1 != 6) return 1;
    double x = stod(s);
    if (!(x >= 0 && x <= 64)) return 1;
    string t;
    if (!(bru >> t)) return 0;  // max test: no reference answer
    return fabs(x - stod(t)) <= 1.5e-6 ? 0 : 1;
}
