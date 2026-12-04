// Checker for Lost In The Woods: ./check <in> <sol_out> <brute_out>. The judge accepts an absolute error of
// 1e-5; the kit asks for 1e-6 (both programs print 6 decimals of a value computed to about 1e-10).
// With an empty <brute_out> (max tests) it checks that the output is one finite number with
// 1 <= answer <= 2 M (N - 1): the hitting time is at most the commute time 2 M R_eff, and the effective
// resistance between two vertices is at most their distance, at most N - 1.
#include <cmath>
#include <fstream>
#include <string>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    long long n, m;
    if (!(in >> n >> m)) return 2;
    string s, extra;
    if (!(sol >> s) || (sol >> extra)) return 1;
    double x;
    try {
        size_t used = 0;
        x = stod(s, &used);
        if (used != s.size()) return 1;
    } catch (...) {
        return 1;
    }
    if (!std::isfinite(x) || x < 1 - 1e-9 || x > 2.0 * m * (n - 1) + 1e-6) return 1;
    string t;
    if (!(bru >> t)) return 0;  // max test: no reference answer
    return fabs(x - stod(t)) <= 1e-6 ? 0 : 1;
}
