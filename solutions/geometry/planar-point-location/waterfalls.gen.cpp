// Test generator for UVa 833: segments that do not touch and are not horizontal, all x coordinates (ends and sources) different,
// sources not on a segment, every y >= 1 (the ground is y = 0).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..3 cases with NP <= 8, NS <= 8, x <= 40, y <= 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    one case, NP = NS = 1e5 (the statement gives no limits), shape by seed % 3: 0 short segments everywhere; 1 long stairs: each
//          segment pours onto the next one (chains of 1e5 falls); 2 long nearly parallel segments, coordinates up to 1e9
// Edge cases:
//   1. the official sample
//   2. a source below every segment, and sources left and right of all of them
//   3. three stairs that pour in turn to the left and to the right
//   4. a lower end is just above another segment's end, and just beside it
//   5. a second case after the first (a blank line between the outputs)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
struct S {
    P a, b;
};
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool on(const S &s, P q) { return cross(s.a, s.b, q) == 0 && min(s.a, s.b) <= q && q <= max(s.a, s.b); }
bool touch(const S &s, const S &t) {
    if (on(s, t.a) || on(s, t.b) || on(t, s.a) || on(t, s.b)) return true;
    return sgn(cross(s.a, s.b, t.a)) * sgn(cross(s.a, s.b, t.b)) < 0 && sgn(cross(t.a, t.b, s.a)) * sgn(cross(t.a, t.b, s.b)) < 0;
}
void one(const vector<S> &v, const vector<P> &q) {
    string out = to_string(v.size()) + '\n';
    for (auto &[a, b] : v)
        out += to_string(a.first) + ' ' + to_string(a.second) + ' ' + to_string(b.first) + ' ' + to_string(b.second) + '\n';
    out += to_string(q.size()) + '\n';
    for (auto &[x, y] : q) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}

bool edge(int c) {
    vector<S> v{{{14, 7}, {3, 4}}, {{11, 13}, {16, 11}}, {{1, 10}, {6, 7}}, {{2, 1}, {4, 3}}};
    vector<P> q{{10, 4}, {14, 14}, {2, 13}};
    switch (c) {
        case 1: cout << "1\n\n", one(v, q); return true;
        case 2: cout << "1\n\n", one(v, {{5, 2}, {0, 20}, {17, 20}, {7, 1}}); return true;
        case 3: cout << "1\n\n", one({{{1, 9}, {8, 7}}, {{6, 4}, {12, 6}}, {{3, 3}, {9, 1}}, {{14, 2}, {2, 1}}}, {{4, 20}, {11, 20}, {13, 20}, {7, 5}}); return true;
        case 4: cout << "1\n\n", one({{{10, 9}, {20, 8}}, {{21, 9}, {30, 7}}, {{19, 5}, {5, 6}}, {{18, 2}, {22, 4}}}, {{12, 30}, {23, 30}, {6, 7}}); return true;
        case 5: cout << "2\n\n", one(v, q), cout << '\n', one({{{5, 5}, {1, 1}}}, {{3, 9}, {4, 1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000;
        vector<S> v;
        vector<P> q;
        int shape = seed % 3;
        vector<ll> xs(3 * N);  // different x for everything
        for (int i = 0; i < 3 * N; ++i) xs[i] = 3000ll * i + rnd(0, 2999);
        if (shape == 0) {
            for (int i = 0; i < N; ++i) {  // ends 3i and 3i + 2 apart by three steps, each in a band of its own
                ll y = 9000ll * rnd(1, 100000);
                v.push_back({{xs[3 * i], y + rnd(0, 4000)}, {xs[3 * i + 2], y + rnd(4001, 8000)}});
                q.push_back({xs[3 * i + 1], rnd(1, 1000000000)});
            }
        } else if (shape == 1) {
            for (int i = 0; i < N; ++i) {  // segment i ends at the right above segment i + 1
                ll y = 9000ll * (N - i) + 10;
                v.push_back({{xs[3 * i], y + 4000}, {i + 1 < N ? xs[3 * i + 4] : xs[3 * N - 1] + 5000, y}});
                q.push_back({xs[3 * i + 2], 950000000});
            }
        } else {
            for (int i = 0; i < N; ++i) {
                ll y = 9000ll * (i + 1);
                v.push_back({{xs[i], y + rnd(0, 4000)}, {xs[3 * N - 1 - i], y + rnd(4001, 8000)}});
                q.push_back({xs[N + i], rnd(1, 1000000000)});
            }
        }
        shuffle(v.begin(), v.end(), rng);
        cout << "1\n\n";
        one(v, q);
        return 0;
    }
    int t = rnd(1, 3);
    cout << t << "\n\n";
    for (int k = 0; k < t; ++k) {
        int n = rnd(1, 8), m = rnd(1, 8);
        vector<ll> xs(41);
        for (int i = 0; i <= 40; ++i) xs[i] = i;
        shuffle(xs.begin(), xs.end(), rng);
        vector<S> v;
        for (int tries = 0; tries < 200 && (int)v.size() < n; ++tries) {
            S s{{xs[0], rnd(1, 12)}, {xs[1], rnd(1, 12)}};
            bool ok = s.a.second != s.b.second;
            for (auto &o : v) ok = ok && !touch(s, o);
            if (ok) v.push_back(s), xs.erase(xs.begin(), xs.begin() + 2);
            else shuffle(xs.begin(), xs.end(), rng);
        }
        vector<P> q;
        while ((int)q.size() < m) {
            P p{xs[0], rnd(1, 14)};
            bool ok = true;
            for (auto &o : v) ok = ok && !on(o, p);
            if (ok) q.push_back(p), xs.erase(xs.begin());
        }
        if (k) cout << '\n';
        one(v, q);
    }
    return 0;
}
