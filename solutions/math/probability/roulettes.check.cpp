// Checker for ABC314 E Roulettes: ./check <in> <sol_out> <brute_out>. The judge accepts an absolute or relative
// error of 1e-5; the kit is stricter (1e-7 relative or absolute), since both programs compute the exact value
// up to rounding. With an empty <brute_out> (max tests) it checks that the output is one finite number with
// C_min <= answer <= M * C_max * 100 (each play costs at least C_min; a wheel gains a point with probability
// at least 1/100 per play, so M * 100 plays of the best wheel suffice in expectation).
#include <algorithm>
#include <cmath>
#include <fstream>
#include <string>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    if (!(in >> n >> m)) return 2;
    long long cmin = 1LL << 60, cmax = 0;
    for (int i = 0; i < n; ++i) {
        long long c;
        int p;
        in >> c >> p;
        for (int j = 0, v; j < p; ++j) in >> v;
        cmin = min(cmin, c);
        cmax = max(cmax, c);
    }
    string s, extra;
    if (!(sol >> s) || (sol >> extra)) return 1;
    double x;
    try {
        x = stod(s);
    } catch (...) {
        return 1;
    }
    if (!std::isfinite(x) || x < cmin * (1 - 1e-9) || x > (double)m * cmax * 100 * (1 + 1e-9)) return 1;
    string t;
    if (!(bru >> t)) return 0;  // max test: no reference answer
    double y = stod(t);
    return fabs(x - y) <= 1e-7 * max(1.0, fabs(y)) ? 0 : 1;
}
