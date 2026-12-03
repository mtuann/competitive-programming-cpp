// Checker for CSES 2195 Convex Hull (the points may be printed in any order).
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// With a brute output: the printed set must equal the brute set (no repeats).
// Without one (max tests): k and k distinct input points, and the points of minimum and maximum
// x and y (always on the hull) must be among them.
#include <fstream>
#include <iostream>
#include <set>
#include <utility>
#include <vector>
using namespace std;
typedef pair<long long, long long> P;

bool read_set(ifstream &f, set<P> &s, size_t &k) {
    long long kk;
    if (!(f >> kk) || kk < 0) return false;
    k = kk;
    for (size_t i = 0; i < k; ++i) {
        P p;
        if (!(f >> p.first >> p.second)) return false;
        s.insert(p);
    }
    return true;
}

int fail(const char *why) {
    cerr << "WRONG: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]), bo(argv[3]);
    int n;
    in >> n;
    vector<P> pts(n);
    set<P> input;
    for (auto &p : pts) in >> p.first >> p.second, input.insert(p);
    set<P> got;
    size_t k;
    if (!read_set(so, got, k)) return fail("cannot read the solution output");
    if (got.size() != k) return fail("a point is printed twice");
    for (const P &p : got)
        if (!input.count(p)) return fail("a printed point is not in the input");
    set<P> want;
    size_t kb;
    if (read_set(bo, want, kb)) return got == want ? 0 : fail("the set of boundary points differs");
    P mnx = pts[0], mxx = pts[0], mny = pts[0], mxy = pts[0];
    for (const P &p : pts) {
        if (p.first < mnx.first) mnx = p;
        if (p.first > mxx.first) mxx = p;
        if (p.second < mny.second) mny = p;
        if (p.second > mxy.second) mxy = p;
    }
    for (const P &p : {mnx, mxx, mny, mxy})
        if (!got.count(p)) return fail("an extreme point is missing");
    return 0;
}
