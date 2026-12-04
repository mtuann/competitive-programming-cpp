// Generator for Luogu P4719 (dynamic DP, maximum-weight independent set with point updates).
// Usage: ./gen <seed> [small|edge|max]
// Edge cases (./gen k edge, k = 1..12; exit code 3 after the last):
//   1  n = 1, the single weight goes negative, positive, zero
//   2  n = 2, both weights positive: only one can be taken
//   3  a path of 8 vertices (one heavy chain), alternating updates
//   4  a star with center 1 (every leaf is a light child of the root)
//   5  a star with center 5 (the root 1 is a leaf of the star)
//   6  every weight -100 (answer 0: the empty set), updates keep them negative
//   7  every weight 100, a complete binary tree of 15 vertices
//   8  the same vertex updated 10 times (deep leaf of a path), values -100..100
//   9  a caterpillar: a path with one leaf on each vertex
//  10  two long chains joined at the root, updates on both bottoms
//  11  weights 0 everywhere, then one +100 at a time
//  12  the path 1 - 8 - 7 - ... - 2: below the root every child has a smaller id than its parent
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<long long>& w, const vector<pair<int, int>>& e, const vector<pair<int, long long>>& q) {
    cout << n << ' ' << q.size() << '\n';
    for (int i = 1; i <= n; ++i) cout << w[i] << " \n"[i == n];
    for (auto [u, v] : e) cout << u << ' ' << v << '\n';
    for (auto [x, y] : q) cout << x << ' ' << y << '\n';
}

// Random tree on 1..n of a given shape: 0 random parent, 1 path, 2 star, 3 binary heap, 4 sqrt-many chains,
// 5 parent among the last few (deep, many short branches). Labels are shuffled except for shape 1 and 2.
vector<pair<int, int>> tree(int n, int shape) {
    vector<int> par(n + 1, 0);
    int c = 1;
    while ((long long)c * c < n) ++c;
    for (int i = 2; i <= n; ++i) {
        if (shape == 0) par[i] = (int)rnd(1, i - 1);
        else if (shape == 1) par[i] = i - 1;
        else if (shape == 2) par[i] = 1;
        else if (shape == 3) par[i] = i / 2;
        else if (shape == 4) par[i] = (i - 2) % c == 0 ? 1 : i - 1;
        else par[i] = (int)rnd(max(1, i - 5), i - 1);
    }
    vector<int> lab(n + 1);
    for (int i = 1; i <= n; ++i) lab[i] = i;
    if (shape != 1 && shape != 2) shuffle(lab.begin() + 2, lab.end(), rng);
    vector<pair<int, int>> e;
    for (int i = 2; i <= n; ++i) {
        if (rng() % 2) e.push_back({lab[i], lab[par[i]]});
        else e.push_back({lab[par[i]], lab[i]});
    }
    shuffle(e.begin(), e.end(), rng);
    return e;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<long long> w;
        vector<pair<int, int>> e;
        vector<pair<int, long long>> q;
        int n = 0;
        auto path = [&](int k) { for (int i = 2; i <= k; ++i) e.push_back({i - 1, i}); };
        switch (seed) {
            case 1: n = 1, w = {0, 5}, q = {{1, -3}, {1, 7}, {1, 0}}; break;
            case 2: n = 2, w = {0, 3, 4}, e = {{1, 2}}, q = {{1, 5}, {2, 5}, {2, -1}}; break;
            case 3:
                n = 8, w = {0, 1, 2, 3, 4, 5, 6, 7, 8}, path(8);
                for (int i = 1; i <= 8; ++i) q.push_back({i, (i % 2 ? 100 : -100)});
                break;
            case 4:
                n = 9, w.assign(10, 10);
                for (int i = 2; i <= 9; ++i) e.push_back({1, i});
                q = {{1, 100}, {1, -5}, {3, -100}, {9, 50}};
                break;
            case 5:
                n = 9, w.assign(10, 7);
                for (int i = 1; i <= 9; ++i) if (i != 5) e.push_back({5, i});
                q = {{5, 100}, {1, -100}, {5, -1}, {2, 0}};
                break;
            case 6:
                n = 10, w.assign(11, -100), e = tree(10, 0);
                for (int i = 1; i <= 10; ++i) q.push_back({i, -1 - (int)rnd(0, 99)});
                break;
            case 7:
                n = 15, w.assign(16, 100), e = tree(15, 3);
                q = {{1, 100}, {8, -100}, {2, 100}, {15, 0}};
                break;
            case 8:
                n = 12, w.assign(13, 1), path(12);
                for (int k = 0; k < 10; ++k) q.push_back({12, -100 + 20 * k});
                break;
            case 9:
                n = 12, w.assign(13, 5);
                for (int i = 2; i <= 6; ++i) e.push_back({i - 1, i});
                for (int i = 7; i <= 12; ++i) e.push_back({i - 6, i});
                q = {{3, 100}, {9, 100}, {1, -100}, {12, 60}};
                break;
            case 10:
                n = 11, w.assign(12, 2);
                e = {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {1, 7}, {7, 8}, {8, 9}, {9, 10}, {10, 11}};
                q = {{6, 100}, {11, 100}, {6, -100}, {1, 100}};
                break;
            case 11:
                n = 7, w.assign(8, 0), e = tree(7, 0);
                for (int i = 1; i <= 7; ++i) q.push_back({i, 100});
                break;
            case 12:
                n = 8, w = {0, 4, -3, 8, 1, 6, -2, 5, 7};
                e.push_back({1, 8});  // the path 1 - 8 - 7 - ... - 2: every child has a smaller id than its parent
                for (int i = 8; i > 2; --i) e.push_back({i, i - 1});
                q = {{8, -100}, {1, 100}, {4, 100}};
                break;
            default: return 3;
        }
        if ((int)e.size() != n - 1) return 1;
        print(n, w, e, q);
        return 0;
    }
    int n, m, shape;
    if (mode == "max") {  // seeds 1, 2, 3: random, path, binary heap (most light edges); then sqrt chains, star, deep
        static const int shapes[6] = {0, 1, 3, 4, 2, 5};
        n = 100000, m = 100000, shape = shapes[(seed - 1 + 600) % 6];
    } else
        n = (int)rnd(1, 10), m = (int)rnd(1, 10), shape = (int)rnd(0, 5);
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) w[i] = rnd(-100, 100);
    vector<pair<int, long long>> q;
    for (int i = 0; i < m; ++i) q.push_back({(int)rnd(1, n), rnd(-100, 100)});
    print(n, w, tree(n, shape), q);
}
