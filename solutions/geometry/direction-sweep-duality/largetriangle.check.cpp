// Checker for Codeforces 1019D: ./check <in> <solution-output> <brute-output>. Exit 0 = accept.
// "Yes" must come with three different input points whose triangle has area exactly S; the verdict must match the brute
// force. Without a reference (max tests) only the three points of a "Yes" are checked.
#include <fstream>
#include <iostream>
#include <set>
#include <string>
#include <utility>
using namespace std;

int fail(const string &why) {
    cout << "WA: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), out(argv[2]), ref(argv[3]);
    int n;
    long long s;
    in >> n >> s;
    set<pair<long long, long long>> pts;
    for (int i = 0; i < n; ++i) {
        long long x, y;
        in >> x >> y;
        pts.insert({x, y});
    }
    string mine, theirs, extra;
    if (!(out >> mine)) return fail("empty output");
    ref >> theirs;
    if (mine != "Yes" && mine != "No") return fail("the first word must be Yes or No");
    if (mine == "Yes") {
        pair<long long, long long> t[3];
        for (auto &[x, y] : t)
            if (!(out >> x >> y)) return fail("three points expected");
        if (t[0] == t[1] || t[0] == t[2] || t[1] == t[2]) return fail("the points must be different");
        for (auto &q : t)
            if (!pts.count(q)) return fail("not an input point");
        __int128 a = (__int128)(t[1].first - t[0].first) * (t[2].second - t[0].second) -
                     (__int128)(t[1].second - t[0].second) * (t[2].first - t[0].first);
        if (a < 0) a = -a;
        if (a != 2 * (__int128)s) return fail("wrong area");
    }
    if (out >> extra) return fail("extra output");
    if (!theirs.empty() && mine != theirs) return fail("verdict " + mine + ", reference " + theirs);
    return 0;
}
