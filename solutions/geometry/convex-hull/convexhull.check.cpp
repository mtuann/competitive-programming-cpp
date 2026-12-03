// Checker for CSES 2195 Convex Hull: "You can print the points in any order. Print all points that lie on
// the convex hull."
// Usage: ./check <input> <solution-output> <reference-output>   exit code 0 = accepted.
// The answer is checked from the input alone (the reference is not needed, so max tests are fully checked):
// the solution prints k and k distinct input points, and this set must equal the set of input points on the
// hull boundary. That set is found here independently: the strict hull (vertices only) by the monotone chain,
// then a point is on the boundary when its x is the minimum or maximum x (every such point lies on the hull's
// vertical side there), or when it lies on the lower or the upper chain edge above / below its x.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;
typedef long long ll;
typedef pair<ll, ll> P;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

__int128 cross(const P &o, const P &a, const P &b) {
    return (__int128)(a.first - o.first) * (b.second - o.second) - (__int128)(a.second - o.second) * (b.first - o.first);
}

// The chain edge (c[j-1], c[j]) with c[j-1].x < p.x <= c[j].x; p is on it iff the cross product is 0.
bool on_chain(const vector<P> &c, const P &p) {
    size_t j = lower_bound(c.begin(), c.end(), p.first, [](const P &q, ll x) { return q.first < x; }) - c.begin();
    if (j == 0 || j == c.size()) return false;
    return cross(c[j - 1], c[j], p) == 0;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <reference-output>");
    ifstream in(argv[1]), sol(argv[2]);
    int n;
    in >> n;
    vector<P> pts(n);
    for (auto &p : pts) in >> p.first >> p.second;
    set<P> input(pts.begin(), pts.end());

    ll k;
    if (!(sol >> k)) return reject("no point count printed");
    if (k < 3 || k > n) return reject("point count " + to_string(k) + " outside 3..n");
    set<P> got;
    for (ll i = 0; i < k; ++i) {
        P p;
        if (!(sol >> p.first >> p.second)) return reject("fewer than k points");
        if (!input.count(p)) return reject("a printed point is not in the input");
        if (!got.insert(p).second) return reject("a point is printed twice");
    }
    string extra;
    if (sol >> extra) return reject("extra output");

    sort(pts.begin(), pts.end());
    vector<P> lower, upper;  // strict chains from the leftmost to the rightmost point
    for (const P &p : pts) {
        while (lower.size() >= 2 && cross(lower[lower.size() - 2], lower.back(), p) <= 0) lower.pop_back();
        lower.push_back(p);
        while (upper.size() >= 2 && cross(upper[upper.size() - 2], upper.back(), p) >= 0) upper.pop_back();
        upper.push_back(p);
    }
    ll min_x = pts.front().first, max_x = pts.back().first;
    size_t boundary = 0;
    for (const P &p : pts) {
        bool on = p.first == min_x || p.first == max_x || on_chain(lower, p) || on_chain(upper, p);
        if (on) {
            ++boundary;
            if (!got.count(p)) return reject("boundary point (" + to_string(p.first) + "," + to_string(p.second) + ") is missing");
        } else if (got.count(p)) {
            return reject("point (" + to_string(p.first) + "," + to_string(p.second) + ") is not on the hull boundary");
        }
    }
    if (boundary != got.size()) return reject("the printed set differs from the boundary points");
    return 0;
}
