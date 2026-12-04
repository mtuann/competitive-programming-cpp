// Generator for Library Checker Point Set Tree Path Composite Sum (Fixed Root), static top tree kit: a copy of
// pointsettreepathcompositesum.gen.cpp with one more shape, the recursive tree (a heavy path of about n/2
// vertices whose top vertex carries the same structure again as a light subtree; it is the tree that makes a
// cluster tree split by piece count deep). Max seeds: random, path, recursive, binary heap, sqrt chains, star,
// deep.
// Usage: ./gen <seed> [small|edge|max]
// Edge cases (./gen k edge, k = 1..10; exit code 3 after the last):
//   1  N = 1 (no edge), the only value updated: the answer is a_0
//   2  N = 2, edge given as "1 0" (child first), both query types
//   3  a path 0 - 1 - ... - 7 (one heavy chain), every edge updated
//   4  a star around 0: every edge is light, edge updates go through the light-edge patch
//   5  a star around 3 (root 0 is a leaf): one heavy edge from 0, the rest below
//   6  values and coefficients MOD - 1 everywhere (largest products)
//   7  b = 1, c = 0 everywhere: the answer is the plain sum of a
//   8  c = 0 and a = 0 after updates: answer 0
//   9  a complete binary tree of 15 vertices, updates on deep leaves and on the root's edges
//  10  edges listed with random orientation and shuffled ids on a random tree, 12 queries
#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;
static constexpr long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int u, v; long long b, c; };

vector<int> parents(int n, int shape) {  // parent of i (0-based, root 0); shapes as in the P4719 generator
    vector<int> par(n, -1);
    if (shape == 6) {  // recursive: path of about s/2 vertices, the same structure below its top vertex
        int cnt = 0, above = -1, s = n;
        while (s > 0) {
            int len = min(s, s / 2 + 1), first = cnt;
            for (int i = 0; i < len; ++i) par[cnt] = (i == 0 ? above : cnt - 1), ++cnt;
            above = first, s -= len;
        }
        return par;
    }
    int c = 1;
    while ((long long)c * c < n) ++c;
    for (int i = 1; i < n; ++i) {
        if (shape == 0) par[i] = (int)rnd(0, i - 1);
        else if (shape == 1) par[i] = i - 1;
        else if (shape == 2) par[i] = 0;
        else if (shape == 3) par[i] = (i - 1) / 2;
        else if (shape == 4) par[i] = (i - 1) % c == 0 ? 0 : i - 1;
        else par[i] = (int)rnd(max(0, i - 5), i - 1);
    }
    return par;
}

void print(int n, const vector<long long>& a, const vector<E>& e, const vector<string>& q) {
    cout << n << ' ' << q.size() << '\n';
    for (int i = 0; i < n; ++i) cout << a[i] << " \n"[i == n - 1];
    for (auto& x : e) cout << x.u << ' ' << x.v << ' ' << x.b << ' ' << x.c << '\n';
    for (auto& s : q) cout << s << '\n';
}

string qa(int w, long long x) { return "0 " + to_string(w) + " " + to_string(x); }
string qe(int e, long long y, long long z) { return "1 " + to_string(e) + " " + to_string(y) + " " + to_string(z); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    int n = 0;
    vector<long long> a;
    vector<E> e;
    vector<string> q;
    auto fromPar = [&](const vector<int>& par, long long bmax, long long cmax, bool shuffleIds) {
        vector<int> lab(n);
        for (int i = 0; i < n; ++i) lab[i] = i;
        if (shuffleIds) shuffle(lab.begin() + 1, lab.end(), rng);
        for (int i = 1; i < n; ++i) {
            E x{lab[i], lab[par[i]], rnd(1, bmax), rnd(0, cmax)};
            if (shuffleIds && rng() % 2) swap(x.u, x.v);
            e.push_back(x);
        }
        if (shuffleIds) shuffle(e.begin(), e.end(), rng);
    };
    if (mode == "edge") {
        switch (seed) {
            case 1: n = 1, a = {5}, q = {qa(0, 7), qa(0, 0), qa(0, MOD - 1)}; break;
            case 2: n = 2, a = {1, 2}, e = {{1, 0, 3, 4}}, q = {qa(1, 10), qe(0, 2, 0), qa(0, 5), qe(0, 1, MOD - 1)}; break;
            case 3:
                n = 8, a.assign(8, 1), fromPar(parents(8, 1), 5, 5, false);
                for (int i = 0; i < 7; ++i) q.push_back(qe(i, i + 1, 7 - i));
                q.push_back(qa(7, 100));
                break;
            case 4:
                n = 8, a.assign(8, 2), fromPar(parents(8, 2), 5, 5, false);
                for (int i = 0; i < 7; ++i) q.push_back(qe(i, 3, i));
                q.push_back(qa(0, 9));
                break;
            case 5:
                n = 8, a = {1, 2, 3, 4, 5, 6, 7, 8};
                e = {{0, 3, 2, 1}, {3, 1, 3, 1}, {3, 2, 4, 1}, {4, 3, 5, 1}, {3, 5, 6, 1}, {6, 3, 7, 1}, {3, 7, 8, 1}};
                q = {qe(0, 9, 9), qe(3, 1, 0), qa(3, 0), qa(0, 100)};
                break;
            case 6:
                n = 9, a.assign(9, MOD - 1), fromPar(parents(9, 0), 1, 1, false);
                for (auto& x : e) x.b = x.c = MOD - 1;
                q = {qa(8, MOD - 1), qe(3, MOD - 1, MOD - 1), qa(0, MOD - 2)};
                break;
            case 7:
                n = 10, fromPar(parents(10, 0), 1, 0, true);
                for (int i = 0; i < n; ++i) a.push_back(rnd(0, 100));
                q = {qa(4, 50), qa(9, 0)};
                break;
            case 8:
                n = 6, a.assign(6, 3), fromPar(parents(6, 0), 9, 0, false);
                for (int i = 0; i < 6; ++i) q.push_back(qa(i, 0));
                break;
            case 9:
                n = 15, a.assign(15, 1), fromPar(parents(15, 3), 9, 9, false);
                q = {qa(14, 1000), qa(7, 0), qe(0, 2, 3), qe(1, 5, 0), qe(13, 1, 1)};
                break;
            case 10:
                n = 9, fromPar(parents(9, 0), 20, 20, true);
                for (int i = 0; i < n; ++i) a.push_back(rnd(0, 20));
                for (int i = 0; i < 12; ++i)
                    q.push_back(rng() % 2 ? qa((int)rnd(0, n - 1), rnd(0, 20)) : qe((int)rnd(0, n - 2), rnd(1, 20), rnd(0, 20)));
                break;
            default: return 3;
        }
        print(n, a, e, q);
        return 0;
    }
    int Q, shape;
    long long V;
    if (mode == "max") {  // seeds 1, 2, 3: random, path, recursive; then binary heap, sqrt chains, star, deep
        static const int shapes[7] = {0, 1, 6, 3, 4, 2, 5};
        n = 200000, Q = 200000, shape = shapes[(seed - 1 + 700) % 7], V = MOD - 1;
    } else {
        n = (int)rnd(1, 8), Q = (int)rnd(1, 8), shape = (int)rnd(0, 6), V = rng() % 2 ? 9 : MOD - 1;
    }
    for (int i = 0; i < n; ++i) a.push_back(rnd(0, V));
    fromPar(parents(n, shape), V, V, true);
    for (int i = 0; i < Q; ++i)
        q.push_back(n == 1 || rng() % 2 ? qa((int)rnd(0, n - 1), rnd(0, V)) : qe((int)rnd(0, n - 2), rnd(1, V), rnd(0, V)));
    print(n, a, e, q);
}
