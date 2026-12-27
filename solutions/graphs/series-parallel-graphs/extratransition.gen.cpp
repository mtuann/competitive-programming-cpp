// Test generator for Codeforces 2206G Extra Transition (t test cases; 3 <= n, n - 1 <= m, sums of n and m at most
// 200 000, 1 <= w <= 5000, connected simple graph, a < b).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  4 test cases with n <= 7: a random connected graph, a series-parallel graph, a series-parallel graph with
//          one random extra edge, a series-parallel graph made of chains between a few shared pairs of ends
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum of n or m = 200 000; shape by seed % 7: 0 a path; 1 a cycle through 1 and n; 2 a fan (vertex 1 joined to
//          every vertex of a path); 3 a ladder with 66 666 rungs, 1 and n at opposite corners (bad); 4 n - 2 parallel
//          paths 1 - v - n (half as many vertices); 5 a random series-parallel graph; 6 50 000 test cases with n = 3 or 4
// Edge cases:
//   1. n = 3, the path 1-2-3: the pair (1, 3)
//   2. n = 3, the triangle: nothing to add, prints 0
//   3. n = 3, level 2 is a leaf: bad (official sample 2)
//   4. the square, official sample 1 (two chains share the ends 1 and 4: the pair (1, 4) counts once)
//   5. the square with 1-4 already there: prints 0
//   6. the diamond 1-2, 1-3, 2-3, 2-4, 3-4 (a Wheatstone bridge): bad
//   7. three chains of two edges between 1 and 5: only (1, 5)
//   8. the path 2-1-3: level 2 behind the start: bad
//   9. two chains with shared ends inside a longer chain: 2-3, 3-5, 2-4, 4-5, 1-2, 5-6 (levels 2 and 5 reach degree 2
//      only after the merge; the edge order makes a missing push visible)
//  10. terminals of degree 2: the hexagon through 1 and 6
//  11. K4: bad
//  12. a chain nested in a chain: 1-2, 2-3, 3-4, 4-5, 2-4 (the pair (2, 4) is an input edge)
//  13. the largest weights, a path with n = 6
//  14. a triangle hanging on an inner level: 1-2, 2-5, 2-3, 3-4, 2-4: bad
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Test {
    int n;
    vector<pair<int, int>> e;
};

void print(const vector<Test> &ts, int wmin = 1, int wmax = 5000) {
    string out = to_string(ts.size()) + '\n';
    for (const Test &t : ts) {
        out += to_string(t.n) + ' ' + to_string(t.e.size()) + '\n';
        for (int i = 1; i <= t.n; ++i) out += to_string(rnd(wmin, wmax)) + (i < t.n ? ' ' : '\n');
        for (auto [a, b] : t.e) out += to_string(min(a, b)) + ' ' + to_string(max(a, b)) + '\n';
    }
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print({{3, {{1, 2}, {2, 3}}}}); return true;
        case 2: print({{3, {{1, 2}, {2, 3}, {1, 3}}}}); return true;
        case 3: print({{3, {{1, 3}, {2, 3}}}}); return true;
        case 4: print({{4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}}}}); return true;
        case 5: print({{4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}, {1, 4}}}}); return true;
        case 6: print({{4, {{1, 2}, {1, 3}, {2, 3}, {2, 4}, {3, 4}}}}); return true;
        case 7: print({{5, {{1, 2}, {2, 5}, {1, 3}, {3, 5}, {1, 4}, {4, 5}}}}); return true;
        case 8: print({{3, {{1, 2}, {1, 3}}}}); return true;
        case 9: print({{6, {{2, 3}, {3, 5}, {2, 4}, {4, 5}, {1, 2}, {5, 6}}}}); return true;
        case 10: print({{6, {{1, 2}, {2, 3}, {3, 6}, {1, 4}, {4, 5}, {5, 6}}}}); return true;
        case 11: print({{4, {{1, 2}, {1, 3}, {1, 4}, {2, 3}, {2, 4}, {3, 4}}}}); return true;
        case 12: print({{5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {2, 4}}}}); return true;
        case 13: print({{6, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}}}}, 5000, 5000); return true;
        case 14: print({{5, {{1, 2}, {2, 5}, {2, 3}, {3, 4}, {2, 4}}}}); return true;
    }
    return false;
}

// random names for the inner vertices (1 and n stay), edges in random order
Test relabel(Test t) {
    vector<int> p(t.n + 1);
    for (int i = 0; i <= t.n; ++i) p[i] = i;
    shuffle(p.begin() + 2, p.end() - 1, rng);
    for (auto &[a, b] : t.e) a = p[a], b = p[b];
    shuffle(t.e.begin(), t.e.end(), rng);
    return t;
}

// grow a simple series-parallel graph with terminals 1 and n: subdivide an edge, or put a new chain of two edges
// next to it (keep = the old edge stays; otherwise it is replaced by two chains, so the ends are not adjacent)
Test grow(int n, int mmax) {
    vector<pair<int, int>> e{{1, n}};
    int next = 2;
    while (next < n) {
        int k = rnd(0, (int)e.size() - 1), op = rnd(0, 2);
        auto [x, y] = e[k];
        if ((int)e.size() + 2 > mmax) op = 0;
        if (op == 2 && (next + 1 >= n || (int)e.size() + 3 > mmax)) op = 0;
        if (op == 0) {
            e[k] = {x, next}, e.push_back({next, y}), ++next;
        } else if (op == 1) {
            e.push_back({x, next}), e.push_back({next, y}), ++next;
        } else {
            e[k] = {x, next}, e.push_back({next, y}), ++next;
            e.push_back({x, next}), e.push_back({next, y}), ++next;
        }
    }
    return {n, e};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int M = 200000;
        int shape = (int)(seed % 7), n = M;
        vector<pair<int, int>> e;
        if (shape == 0) {
            for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
        } else if (shape == 1) {
            int half = n / 2;  // 1 - 2 - ... - half - n and 1 - half+1 - ... - n-1 - n
            for (int v = 1; v < half; ++v) e.push_back({v, v + 1});
            e.push_back({half, n}), e.push_back({1, half + 1});
            for (int v = half + 1; v < n; ++v) e.push_back({v, v + 1});
        } else if (shape == 2) {
            n = M / 2 + 1;  // path 2 - 3 - ... - n, and 1 joined to all of them: m = 2n - 3
            for (int v = 2; v <= n; ++v) e.push_back({1, v});
            for (int v = 2; v < n; ++v) e.push_back({v, v + 1});
        } else if (shape == 3) {
            int k = M / 3;  // rails 1..k and k+1..2k, rungs i - (k + i)
            n = 2 * k;
            for (int i = 1; i < k; ++i) e.push_back({i, i + 1}), e.push_back({k + i, k + i + 1});
            for (int i = 1; i <= k; ++i) e.push_back({i, k + i});
        } else if (shape == 4) {
            n = M / 2 + 2;
            for (int v = 2; v < n; ++v) e.push_back({1, v}), e.push_back({v, n});
        } else if (shape == 5) {
            n = 120000;
            Test t = grow(n, M);
            e = t.e;
        } else {
            vector<Test> ts;
            for (int i = 0; i < 50000; ++i)
                ts.push_back(i % 2 ? Test{3, {{1, 2}, {2, 3}, {1, 3}}} : Test{4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}}});
            print(ts);
            return 0;
        }
        print({relabel({n, e})}, shape <= 1 ? 5000 : 1, 5000);
        return 0;
    }
    vector<Test> ts;
    {  // a random connected graph: a random tree plus random edges
        int n = rnd(3, 7), extra = rnd(0, 4);
        set<pair<int, int>> e;
        for (int v = 2; v <= n; ++v) e.insert({rnd(1, v - 1), v});
        while (extra--) {
            int a = rnd(1, n), b = rnd(1, n);
            if (a != b) e.insert({min(a, b), max(a, b)});
        }
        ts.push_back({n, vector<pair<int, int>>(e.begin(), e.end())});
    }
    ts.push_back(relabel(grow(rnd(3, 7), 100)));
    {
        Test t = relabel(grow(rnd(3, 7), 100));
        int a = rnd(1, t.n), b = rnd(1, t.n);
        bool ok = a != b;
        for (auto [x, y] : t.e) ok = ok && !(min(x, y) == min(a, b) && max(x, y) == max(a, b));
        if (ok) t.e.push_back({a, b});
        ts.push_back(t);
    }
    {  // chains between 1, 2 and n
        int n = rnd(5, 7);
        vector<pair<int, int>> e;
        int v = 3;
        for (; v < n; ++v) {
            int side = v == 3 ? 0 : v == 4 ? 1 : rnd(0, 1);
            e.push_back({side ? 2 : 1, v}), e.push_back({v, side ? n : 2});
        }
        if (n == 4) e.push_back({2, n});
        ts.push_back(relabel({n, e}));
    }
    print(ts, 1, 9);
    return 0;
}
