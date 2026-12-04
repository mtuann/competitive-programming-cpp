// Test generator for the Perceptron Classification Benchmark (repo benchmark; limits fixed by the note):
// 1 <= n <= 500, 1 <= d <= 4, 1 <= q <= 1000, integer coordinates |x| <= 20, labels +1 / -1, and an integer (u, c)
// with |u_j|, |c| <= 3 and y (u . x + c) >= 1 for every training example (the generator picks (u, c) and labels
// the points by it, skipping points with u . x + c = 0). Prints "n d q", n lines "y x_1 .. x_d", q query lines.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, d <= 3, |x| <= 5
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 500, d = 4, q = 1000; shape by seed % 4: 0 uniform in [-20, 20]^4; 1 only points with
//          |u . x + c| <= |c| + 2 gcd(u) (every point near the separator); 2 as 1, sorted so the points with
//          the largest |x| come first; 3 the shape-1 input with the most updates among 40 random (u, c)
// Edge cases:
//   1. one positive point at the origin: w . x + b = 0 is a mistake, 1 update (b = 1)
//   2. one negative point at the origin: 1 update (b = -1); a query exactly on the line is predicted +1
//   3. the page's worked example (5 updates in 3 passes), with queries
//   4. all labels +1, far from the origin
//   5. d = 1, the classes alternate in the input order
//   6. duplicate points (each counted every pass)
//   7. d = 1, label +1 iff x > -3: the separator needs the bias
//   8. 200 points in [-20, 20]^3 separated by the largest allowed (u, c) = (3, 3, 3, 3)
//   9. the trained line is x + y = 0 (2 updates); 9 queries on it, each must print +1
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;
using ll = long long;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Data {
    int d;
    vector<vector<ll>> x;
    vector<int> y;
    vector<vector<ll>> q;
};

void print(const Data& D) {
    printf("%d %d %d\n", (int)D.x.size(), D.d, (int)D.q.size());
    for (size_t i = 0; i < D.x.size(); ++i) {
        printf("%d", D.y[i]);
        for (ll v : D.x[i]) printf(" %lld", v);
        printf("\n");
    }
    for (auto& p : D.q) {
        for (int j = 0; j < D.d; ++j) printf(j ? " %lld" : "%lld", p[j]);
        printf("\n");
    }
}

ll eval(const vector<ll>& u, ll c, const vector<ll>& x) {
    ll s = c;
    for (size_t j = 0; j < x.size(); ++j) s += u[j] * x[j];
    return s;
}

// n labeled points in [-C, C]^d separated by (u, c); near = true keeps only points with |u . x + c| <= band,
// band = |c| + 2 gcd(u) (u . x + c only takes values c + gcd(u) * t, so a fixed band like 2 could be empty)
Data make(int n, int d, int q, int C, vector<ll> u, ll c, bool near = false) {
    Data D{d, {}, {}, {}};
    ll g = 0;
    for (ll v : u) g = gcd(g, llabs(v));
    ll band = near ? llabs(c) + 2 * g : 0;
    while ((int)D.x.size() < n) {
        vector<ll> x(d);
        for (ll& v : x) v = rnd(-C, C);
        ll s = eval(u, c, x);
        if (s == 0 || (band && llabs(s) > band)) continue;
        D.x.push_back(x);
        D.y.push_back(s > 0 ? 1 : -1);
    }
    for (int i = 0; i < q; ++i) {
        vector<ll> x(d);
        for (ll& v : x) v = rnd(-C, C);
        D.q.push_back(x);
    }
    return D;
}

ll updates(const Data& D) {  // the perceptron's update count on D (the benchmark's answer line 1)
    vector<ll> w(D.d, 0);
    ll b = 0, cnt = 0;
    for (bool clean = false; !clean;) {
        clean = true;
        for (size_t i = 0; i < D.x.size(); ++i) {
            if (D.y[i] * (eval(w, b, D.x[i])) > 0) continue;
            for (int j = 0; j < D.d; ++j) w[j] += D.y[i] * D.x[i][j];
            b += D.y[i], ++cnt, clean = false;
        }
    }
    return cnt;
}

vector<ll> rand_u(int d) {
    vector<ll> u(d);
    do
        for (ll& v : u) v = rnd(-3, 3);
    while (all_of(u.begin(), u.end(), [](ll v) { return v == 0; }));
    return u;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 17);
    Data D;
    if (mode == "edge") {
        switch (seed) {
            case 1: D = {2, {{0, 0}}, {1}, {{0, 0}, {-1, 5}}}; break;
            case 2: D = {2, {{0, 0}}, {-1}, {{0, 0}, {20, 20}}}; break;
            case 3:
                D = {2, {{1, 2}, {-2, -1}, {-5, 4}, {2, 1}, {4, -2}, {-1, -4}}, {1, 1, 1, -1, -1, -1}, {{0, 0}, {3, 1}, {1, 1}, {1, -3}}};
                break;
            case 4: D = make(30, 3, 5, 20, {0, 0, 0}, 2); break;
            case 5:
                D.d = 1;
                for (int i = 1; i <= 20; ++i) D.x.push_back({i % 2 ? i : -i}), D.y.push_back(i % 2 ? 1 : -1);
                D.q = {{0}, {1}, {-1}};
                break;
            case 6:
                D.d = 2;
                for (int r = 0; r < 5; ++r) D.x.push_back({3, -1}), D.y.push_back(1), D.x.push_back({-2, 1}), D.y.push_back(-1);
                D.q = {{0, 0}, {1, 0}};
                break;
            case 7: D = make(40, 1, 10, 20, {1}, 3); break;
            case 8: D = make(200, 3, 50, 20, {3, 3, 3}, 3); break;
            case 9: {
                D = {2, {{2, 0}, {0, 2}, {-2, 0}, {0, -2}}, {1, 1, -1, -1}, {}};
                for (int a = -4; a <= 4; ++a) D.q.push_back({a, -a});  // on the line x + y = 0
                break;
            }
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = seed % 4;
        if (shape == 3) {
            ll most = -1;
            for (int t = 0; t < 40; ++t) {
                Data E = make(500, 4, 1000, 20, rand_u(4), rnd(-3, 3), true);
                ll m = updates(E);
                if (m > most) most = m, D = E;
            }
        } else {
            vector<ll> u = rand_u(4);
            D = make(500, 4, 1000, 20, u, rnd(-3, 3), shape != 0);
            if (shape == 2) {
                vector<int> id(500);
                for (int i = 0; i < 500; ++i) id[i] = i;
                auto norm = [&](int i) { ll s = 0; for (ll v : D.x[i]) s += v * v; return s; };
                sort(id.begin(), id.end(), [&](int a, int b) { return norm(a) > norm(b); });
                Data E{4, {}, {}, D.q};
                for (int i : id) E.x.push_back(D.x[i]), E.y.push_back(D.y[i]);
                D = E;
            }
        }
    } else {
        int d = rnd(1, 3);
        D = make(rnd(1, 10), d, rnd(1, 6), 5, rand_u(d), rnd(-3, 3), rnd(0, 1));
    }
    print(D);
    return 0;
}
