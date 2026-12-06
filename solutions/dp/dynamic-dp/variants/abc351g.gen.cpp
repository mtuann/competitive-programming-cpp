// Generator for AtCoder ABC351 G - Hash on Tree.
// Usage: ./gen <seed> [small|edge|max]
// Edge cases (./gen k edge, k = 1..10; exit code 3 after the last):
//   1  N = 2 (the smallest tree), the root and the leaf updated in turn
//   2  a path 1 - 2 - ... - 8 (one heavy path, every vertex has the hole filled), each vertex updated
//   3  a star around 1 (every child light, one rake over 6 subtrees), leaves updated
//   4  a leaf set to 0: the product at its parent becomes 0, then the leaf comes back (a division-based
//      update would fail here: there is no inverse of 0)
//   5  all values 0, then the root set to MOD - 1
//   6  all values MOD - 1 (largest products) on a random tree of 12 vertices
//   7  a complete binary tree of 15 vertices, updates on deep leaves and on the root
//   8  a caterpillar (path with one leaf per path vertex), updates on the leaves of the path
//   9  the recursive tree (heavy path whose top vertex carries the same structure), 20 vertices
//  10  the same vertex updated 8 times in a row
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;
static constexpr long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// p[i] for i = 2..n with p[i] < i (the statement's form)
vector<int> parents(int n, int shape) {
    vector<int> p(n + 1, 0);
    if (shape == 6) {  // recursive: a path of about s/2 vertices, the same structure below its top vertex
        int cnt = 0, above = 0, s = n;
        while (s > 0) {
            int len = min(s, s / 2 + 1), first = cnt + 1;
            for (int i = 0; i < len; ++i) ++cnt, p[cnt] = (i == 0 ? above : cnt - 1);
            above = first, s -= len;
        }
        return p;
    }
    int c = 1;
    while ((long long)c * c < n) ++c;
    for (int i = 2; i <= n; ++i) {
        if (shape == 0) p[i] = (int)rnd(1, i - 1);                      // random
        else if (shape == 1) p[i] = i - 1;                             // path
        else if (shape == 2) p[i] = 1;                                 // star
        else if (shape == 3) p[i] = i / 2;                             // binary heap
        else if (shape == 4) p[i] = (i - 2) % c == 0 ? 1 : i - 1;      // about sqrt(n) chains from the root
        else if (shape == 5) p[i] = (int)rnd(max(1, i - 5), i - 1);    // deep random
        else p[i] = i % 2 == 0 ? max(1, i - 2) : i - 1;                // caterpillar (7)
    }
    return p;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    int n = 0;
    vector<int> p;
    vector<long long> A;
    vector<pair<int, long long>> q;
    if (mode == "edge") {
        switch (seed) {
            case 1: n = 2, p = parents(2, 1), A = {0, 4, 5}, q = {{1, 7}, {2, 0}, {1, 0}, {2, MOD - 1}}; break;
            case 2:
                n = 8, p = parents(8, 1), A.assign(9, 2);
                for (int v = 1; v <= 8; ++v) q.push_back({v, v * 3});
                break;
            case 3:
                n = 7, p = parents(7, 2), A.assign(8, 3);
                for (int v = 2; v <= 7; ++v) q.push_back({v, v});
                break;
            case 4:
                n = 6, p = parents(6, 3), A = {0, 1, 2, 3, 4, 5, 6};
                q = {{4, 0}, {5, 9}, {2, 1}, {4, 7}, {6, 0}, {3, 2}, {6, 1}};
                break;
            case 5:
                n = 9, p = parents(9, 0), A.assign(10, 0);
                q = {{1, MOD - 1}, {9, 0}, {5, 1}};
                break;
            case 6:
                n = 12, p = parents(12, 0), A.assign(13, MOD - 1);
                q = {{12, MOD - 1}, {1, MOD - 2}, {6, MOD - 1}};
                break;
            case 7:
                n = 15, p = parents(15, 3), A.assign(16, 1);
                q = {{15, 1000}, {8, 0}, {1, 5}, {9, MOD - 1}, {3, 2}};
                break;
            case 8:
                n = 10, p = parents(10, 7), A.assign(11, 2);
                for (int v = 2; v <= 10; v += 2) q.push_back({v, v + 1});
                break;
            case 9:
                n = 20, p = parents(20, 6), A.assign(21, 1);
                for (int v = 20; v >= 1; v -= 3) q.push_back({v, rnd(0, 9)});
                break;
            case 10:
                n = 8, p = parents(8, 0), A.assign(9, 1);
                for (int i = 0; i < 8; ++i) q.push_back({5, i});
                break;
            default: return 3;
        }
    } else {
        int Q, shape;
        long long V;
        if (mode == "max") {  // seeds 1, 2, 3: random, path, recursive; then star, binary heap, sqrt chains, deep, caterpillar
            static const int shapes[8] = {0, 1, 6, 2, 3, 4, 5, 7};
            n = 200000, Q = 200000, shape = shapes[(seed - 1 + 800) % 8], V = MOD - 1;
        } else {
            n = (int)rnd(2, 9), Q = (int)rnd(1, 8), shape = (int)rnd(0, 7), V = rng() % 2 ? 3 : MOD - 1;
        }
        p = parents(n, shape);
        A.assign(n + 1, 0);
        for (int v = 1; v <= n; ++v) A[v] = rnd(0, V);
        for (int i = 0; i < Q; ++i) q.push_back({(int)rnd(1, n), rnd(0, V)});
    }
    cout << n << ' ' << q.size() << '\n';
    for (int i = 2; i <= n; ++i) cout << p[i] << " \n"[i == n];
    for (int v = 1; v <= n; ++v) cout << A[v] << " \n"[v == n];
    for (auto [v, x] : q) cout << v << ' ' << x << '\n';
}
