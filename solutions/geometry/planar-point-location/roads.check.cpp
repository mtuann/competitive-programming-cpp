// Checker for Codeforces 1402B. Usage: ./check <in> <sol_out> <brute_out>   (the brute output is not used)
// Accepts N - 1 new segments between cities that connect everything, such that two segments meet only at an end of both.
// All pairs are tested for N <= 1000; above that a sweep tests the neighbors on the sweep line (Shamos-Hoey).
#include <algorithm>
#include <fstream>
#include <iostream>
#include <map>
#include <numeric>
#include <set>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool inside(P a, P b, P q) { return cross(a, b, q) == 0 && min(a, b) < q && q < max(a, b); }
struct S {
    P a, b;
};
bool conflict(const S &s, const S &t) {
    if (s.a == t.a && s.b == t.b) return true;
    if (inside(s.a, s.b, t.a) || inside(s.a, s.b, t.b) || inside(t.a, t.b, s.a) || inside(t.a, t.b, s.b)) return true;
    return sgn(cross(s.a, s.b, t.a)) * sgn(cross(s.a, s.b, t.b)) < 0 && sgn(cross(t.a, t.b, s.a)) * sgn(cross(t.a, t.b, s.b)) < 0;
}
vector<S> s;
struct Less {
    bool operator()(int i, int j) const {
        const S &e = s[i], &f = s[j];
        if (f.a < e.a) {
            ll c = cross(f.a, f.b, e.a);
            return (c ? c : cross(f.a, f.b, e.b)) < 0;
        }
        ll c = cross(e.a, e.b, f.a);
        return (c ? c : cross(e.a, e.b, f.b)) > 0;
    }
};

int fail(const char *why) {
    cerr << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 3) return 2;
    ifstream in(argv[1]), out(argv[2]);
    int n;
    if (!(in >> n)) return 2;
    map<P, int> id;
    vector<int> c(2 * n);
    iota(c.begin(), c.end(), 0);
    auto find = [&](int v) {
        while (c[v] != v) v = c[v] = c[c[v]];
        return v;
    };
    for (int i = 0; i < 2 * n - 1; ++i) {
        P a, b;
        ifstream &f = i < n ? in : out;
        if (!(f >> a.first >> a.second >> b.first >> b.second)) return i < n ? 2 : fail("too few lines");
        if (i < n) {
            id.insert({a, 2 * i}), id.insert({b, 2 * i + 1});
            c[2 * i] = 2 * i + 1;
        } else {
            if (!id.count(a) || !id.count(b)) return fail("not a city");
            int u = find(id[a]), v = find(id[b]);
            if (u == v) return fail("closes a cycle, so some city stays apart");
            c[u] = v;
        }
        s.push_back({min(a, b), max(a, b)});
    }
    string extra;
    if (out >> extra) return fail("too many lines");
    int m = s.size();
    if (n <= 1000) {
        for (int i = 0; i < m; ++i)
            for (int j = i + 1; j < m; ++j)
                if (conflict(s[i], s[j])) return fail("two segments cross or touch");
        return 0;
    }
    vector<tuple<P, int, int>> ev;
    for (int i = 0; i < m; ++i) ev.push_back({s[i].a, 1, i}), ev.push_back({s[i].b, 0, i});
    sort(ev.begin(), ev.end());
    set<int, Less> act;
    vector<set<int, Less>::iterator> at(m);
    for (auto &[p, start, i] : ev) {
        if (start) {
            auto [it, fresh] = act.insert(i);
            if (!fresh) return fail("overlap");
            at[i] = it;
            if (it != act.begin() && conflict(s[i], s[*prev(it)])) return fail("cross");
            if (next(it) != act.end() && conflict(s[i], s[*next(it)])) return fail("cross");
        } else {
            auto it = act.erase(at[i]);
            if (it != act.begin() && it != act.end() && conflict(s[*it], s[*prev(it)])) return fail("cross");
        }
    }
    return 0;
}
