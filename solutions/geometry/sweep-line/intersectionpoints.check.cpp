// Checker for CSES 1740 Intersection Points: ./check <in> <sol-out> <brute-out>.
// With a brute output: the two integers must be equal. On max tests (empty brute output): when every
// horizontal crosses every vertical (max shape 1), the answer must be h * v (2.5e9, beyond int);
// otherwise any single non-negative integer is accepted.
#include <fstream>
#include <iostream>
#include <vector>
using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), exp(argv[3]);
    long long got, want, extra;
    if (!(sol >> got) || got < 0) { cerr << "bad or missing answer\n"; return 1; }
    if (sol >> extra) { cerr << "extra output\n"; return 1; }
    if (exp >> want) {
        if (got != want) { cerr << "expected " << want << ", got " << got << '\n'; return 1; }
        return 0;
    }
    int n;
    in >> n;
    long long hxlo = -(1LL << 62), hxhi = 1LL << 62, vylo = -(1LL << 62), vyhi = 1LL << 62;  // intersections of ranges
    long long vxmin = 1LL << 62, vxmax = -(1LL << 62), hymin = 1LL << 62, hymax = -(1LL << 62), h = 0, v = 0;
    for (int i = 0; i < n; ++i) {
        long long x1, y1, x2, y2;
        in >> x1 >> y1 >> x2 >> y2;
        if (y1 == y2) ++h, hxlo = max(hxlo, x1), hxhi = min(hxhi, x2), hymin = min(hymin, y1), hymax = max(hymax, y1);
        else ++v, vylo = max(vylo, y1), vyhi = min(vyhi, y2), vxmin = min(vxmin, x1), vxmax = max(vxmax, x1);
    }
    bool complete = h > 0 && v > 0 && hxlo <= vxmin && vxmax <= hxhi && vylo <= hymin && hymax <= vyhi;
    if (complete && got != h * v) { cerr << "complete grid: expected " << h * v << ", got " << got << '\n'; return 1; }
    return 0;
}
