// Test generator for Lost In The Woods (2 <= N <= 20, at most one path between two clearings, no path from a
// clearing to itself, the exit N-1 reachable from clearing 0). Prints "N M" and the M paths "K L".
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  N <= 7, random paths, sometimes a second component or isolated clearings
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 20; shape by seed % 4: 0 dense random (each pair with probability 1/2), 1 random tree plus a few
//          paths, 2 a lollipop (clique of 8..16 holding clearing 0, a path to the exit) with shuffled labels,
//          3 a sparse component with the exit plus a second component and isolated clearings
// Edge cases:
//   1. N = 2, one path 0-1: 1
//   2. official sample 1 (triangle): 2
//   3. official sample 2: 74/11 = 6.727273
//   4. official sample 3, the worked example: 10/3 = 3.333333
//   5. a second component {2, 3} and an isolated clearing 4: only the path 0-1-5 counts, 4
//   6. a path 0-1-...-19: 19^2 = 361
//   7. lollipop: clique on 0..12, path 12-13-...-19: 1153, the slowest graph we know for N = 20
//   8. the lollipop plus the path 1-14: 38854/41 = 947.658537 (default cout precision prints 947.659)
//   9. complete graph K20: 19 (geometric waiting time with p = 1/19)
//  10. star with center 0: 37 (h = 1 + 18/19 (1 + h))
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, vector<pair<int, int>> e, bool shuffleEdges = true) {
    if (shuffleEdges) {
        shuffle(e.begin(), e.end(), rng);
        for (auto& [a, b] : e)
            if (rng() % 2) swap(a, b);
    }
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

// Adds the pair once (no loops, no duplicates).
struct Edges {
    set<pair<int, int>> seen;
    vector<pair<int, int>> list;
    void add(int a, int b) {
        if (a == b) return;
        if (seen.insert({min(a, b), max(a, b)}).second) list.push_back({a, b});
    }
};

vector<pair<int, int>> lollipop(int n, int k) {
    vector<pair<int, int>> e;
    for (int a = 0; a < k; ++a)
        for (int b = a + 1; b < k; ++b) e.push_back({a, b});
    for (int i = k - 1; i < n - 1; ++i) e.push_back({i, i + 1});
    return e;
}

// A connected component on the vertex list `vs` (vs[0] and vs.back() included): a random tree plus extras.
void component(Edges& E, const vector<int>& vs, int extras) {
    for (size_t i = 1; i < vs.size(); ++i) E.add(vs[i], vs[rnd(0, (int)i - 1)]);
    for (int t = 0; t < extras && vs.size() > 1; ++t) E.add(vs[rnd(0, (int)vs.size() - 1)], vs[rnd(0, (int)vs.size() - 1)]);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<pair<int, int>> e;
        switch (seed) {
            case 1: print(2, {{0, 1}}, false); break;
            case 2: print(3, {{0, 1}, {1, 2}, {0, 2}}, false); break;
            case 3: print(5, {{0, 1}, {0, 2}, {1, 2}, {2, 4}, {0, 3}, {3, 4}}, false); break;
            case 4: print(4, {{0, 1}, {1, 3}, {3, 0}, {0, 2}}, false); break;
            case 5: print(6, {{0, 1}, {1, 5}, {2, 3}}, false); break;
            case 6:
                for (int i = 0; i < 19; ++i) e.push_back({i, i + 1});
                print(20, e);
                break;
            case 7: print(20, lollipop(20, 13)); break;
            case 8:
                e = lollipop(20, 13);
                e.push_back({1, 14});
                print(20, e);
                break;
            case 9:
                for (int a = 0; a < 20; ++a)
                    for (int b = a + 1; b < 20; ++b) e.push_back({a, b});
                print(20, e);
                break;
            case 10:
                for (int i = 1; i < 20; ++i) e.push_back({0, i});
                print(20, e);
                break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 20, shape = (int)(seed % 4);
        Edges E;
        if (shape == 0) {
            vector<int> all(n);
            iota(all.begin(), all.end(), 0);
            component(E, all, 0);
            for (int a = 0; a < n; ++a)
                for (int b = a + 1; b < n; ++b)
                    if (rng() % 2) E.add(a, b);
        } else if (shape == 1) {
            vector<int> all(n);
            iota(all.begin(), all.end(), 0);
            shuffle(all.begin() + 1, all.end(), rng);
            component(E, all, rnd(0, 5));
        } else if (shape == 2) {
            int k = rnd(8, 16);
            vector<int> label(n);  // 0 stays in the clique, n-1 stays at the end of the path
            iota(label.begin(), label.end(), 0);
            shuffle(label.begin() + 1, label.begin() + k, rng);
            shuffle(label.begin() + k, label.end() - 1, rng);
            for (auto [a, b] : lollipop(n, k)) E.add(label[a], label[b]);
        } else {
            vector<int> rest;
            for (int v = 1; v < n - 1; ++v) rest.push_back(v);
            shuffle(rest.begin(), rest.end(), rng);
            vector<int> main = {0};
            int sz = rnd(2, 12);
            main.insert(main.end(), rest.begin(), rest.begin() + sz);
            main.push_back(n - 1);
            component(E, main, rnd(0, 4));
            vector<int> other(rest.begin() + sz, rest.end() - 2);  // the last two stay isolated
            component(E, other, rnd(0, 3));
        }
        print(n, E.list);
        return 0;
    }
    int n = rnd(2, 7);
    Edges E;
    vector<int> order(n);
    iota(order.begin(), order.end(), 0);
    shuffle(order.begin() + 1, order.end() - 1, rng);
    int len = rnd(2, n);  // a path from 0 to n-1 through len - 2 other clearings
    vector<int> path(order.begin(), order.begin() + len - 1);
    path.push_back(n - 1);
    for (size_t i = 1; i < path.size(); ++i) E.add(path[i - 1], path[i]);
    int extras = rnd(0, n * (n - 1) / 2);
    for (int t = 0; t < extras; ++t) {
        int a = rnd(0, n - 1), b = rnd(0, n - 1);
        if (rng() % 3 == 0 && (a == 0 || b == 0 || a == n - 1 || b == n - 1)) continue;  // leave some vertices outside
        E.add(a, b);
    }
    print(n, E.list);
    return 0;
}
