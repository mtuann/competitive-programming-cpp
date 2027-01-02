// Test generator for Luogu P2521: river cities (0, 0) and (n, 0), a capital and m other cities with 0 < x < n and
// y > 0, all distinct; each city is removed at most once. 1 < n <= 1e4, 1 <= m <= 1e5, 1 <= q <= 2e5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 9, y <= 5, m <= 12, q <= 20: many collinear cities and equal x; readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    m = 1e5, q = 2e5; shape by seed % 4: 0 uniform; 1 an arch of corners that is removed from the top down;
//          2 a few columns x with very many cities; 3 cities on a line, and every one of them is removed
// Edge cases:
//   1. the official sample
//   2. one city under the capital (never a corner), removed between two queries
//   3. every city is removed; only the capital remains
//   4. three cities with the same x as the capital, removed from the top down
//   5. the capital is under the hull; removing one city brings it back as a corner
//   6. cities collinear with (0, 0) and the capital
//   7. a query before any removal and queries only (no removal at all)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using P = pair<int, int>;
mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, P cap, const vector<P>& c, const vector<int>& op) {  // op: city to remove, 0 = query
    string out = to_string(n) + ' ' + to_string(cap.first) + ' ' + to_string(cap.second) + '\n' + to_string(c.size()) + '\n';
    for (auto& p : c) out += to_string(p.first) + ' ' + to_string(p.second) + '\n';
    out += to_string(op.size()) + '\n';
    for (int u : op) out += u ? "1 " + to_string(u) + '\n' : string("2\n");
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print(4, {2, 1}, {{1, 2}, {3, 2}}, {0, 1, 0, 2, 0}); return true;
        case 2: print(6, {3, 5}, {{3, 1}}, {0, 1, 0}); return true;
        case 3: print(8, {4, 1}, {{1, 3}, {4, 6}, {7, 2}}, {0, 2, 0, 1, 0, 3, 0}); return true;
        case 4: print(6, {2, 1}, {{2, 2}, {2, 3}, {2, 4}}, {0, 3, 0, 2, 0, 1, 0}); return true;
        case 5: print(10, {5, 4}, {{5, 9}, {1, 1}}, {0, 1, 0, 2, 0}); return true;
        case 6: print(9, {6, 6}, {{2, 2}, {4, 4}, {7, 7}, {8, 1}}, {0, 3, 0, 1, 0, 2, 0}); return true;
        case 7: print(3, {1, 1}, {{2, 1}}, {0, 0}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, m, q, h;
    vector<P> c;
    vector<int> order;
    int shape = -1;
    if (mode == "max") {
        n = h = 10000, m = 100000, q = 200000, shape = seed % 4;
    } else {
        n = rnd(3, 9), h = rnd(1, 5), m = rnd(1, min(12, (n - 1) * h - 1)), q = rnd(1, 20);
    }
    set<P> used;
    auto add = [&](int x, int y) {
        if (x > 0 && x < n && y > 0 && y <= h && used.insert({x, y}).second) c.push_back({x, y});
    };
    if (shape == 1) {                                       // corners of y = x (n - x) / 2500, then points below
        for (int x = 1; x < n; ++x) add(x, x * (n - x) / 2500);
        sort(c.begin(), c.end(), [](const P& a, const P& b) { return a.second > b.second; });
    }
    if (shape == 2)
        while ((int)c.size() < m) add(rnd(1, 12) * 800, rnd(1, h));
    if (shape == 3) {
        for (int x = 1; x < n; ++x) add(x, x);
        for (int x = 1; x < n; ++x) add(x, n - x);
    }
    while ((int)c.size() <= m) add(rnd(1, n - 1), shape == 1 || shape == 3 ? rnd(1, h / 4) : rnd(1, h));
    P cap = c.back();
    c.pop_back();
    for (int i = 1; i <= (int)c.size(); ++i) order.push_back(i);
    if (shape != 1 && shape != 3) shuffle(order.begin(), order.end(), rng);
    vector<int> op;
    size_t next_removed = 0;
    while ((int)op.size() < q)
        if (rng() % 2 && next_removed < order.size()) op.push_back(order[next_removed++]);
        else op.push_back(0);
    print(n, cap, c, op);
    return 0;
}
