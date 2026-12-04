// Generator for Codeforces 240E Road Repairs (n cities, m one-way roads, c = 1: needs repairing; root city 1).
// Usage: ./gen <seed> [small|edge|max]
// Edge cases (./gen k edge, k = 1..10; exit code 3 after the last):
//   1-3  the three statement samples (answer 1 / road 2, -1, 0)
//   4  n = 2, one road 1 -> 2 that needs repairing: 1, road 1
//   5  n = 2, the only road goes 2 -> 1: -1
//   6  a good cycle 2 -> 3 -> 4 -> 2 reachable only through a bad road into 3: one repair
//   7  two good cycles, the second reachable only from the first through a bad road: two repairs
//   8  complete digraph on 5 cities, every road bad: 4 repairs
//   9  both directions between 1 and 2 (1 -> 2 bad, 2 -> 1 good) and a good road 1 -> 3: 1 repair
//  10  a long good path 2 -> 3 -> ... -> 8 and bad roads from 1 to each of them: 1 repair (into 2)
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
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int a, b, c; };

void print(int n, vector<E> e, bool shuf = true) {
    if (shuf) shuffle(e.begin(), e.end(), rng);
    cout << n << ' ' << e.size() << '\n';
    for (auto& x : e) cout << x.a << ' ' << x.b << ' ' << x.c << '\n';
}

// m distinct roads; with `reach`, a random arborescence from 1 comes first so the answer is never -1.
vector<E> roads(int n, int m, bool reach, int badPercent) {
    set<pair<int, int>> used;
    vector<E> e;
    auto bad = [&] { return (int)rnd(1, 100) <= badPercent ? 1 : 0; };
    if (reach) {
        vector<int> order(n);
        for (int i = 0; i < n; ++i) order[i] = i + 1;
        shuffle(order.begin() + 1, order.end(), rng);  // order[0] = 1
        for (int i = 1; i < n; ++i) {
            int p = order[rng() % 2 ? rnd(max(0, i - 2), i - 1) : rnd(0, i - 1)];
            used.insert({p, order[i]});
            e.push_back({p, order[i], bad()});
        }
    }
    long long cap = (long long)n * (n - 1);
    while ((long long)e.size() < min<long long>(m, cap)) {
        int a = (int)rnd(1, n), b = (int)rnd(1, n);
        if (a == b || !used.insert({a, b}).second) continue;
        e.push_back({a, b, bad()});
    }
    return e;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<E> e;
        switch (seed) {
            case 1: print(3, {{1, 3, 0}, {3, 2, 1}}, false); break;
            case 2: print(4, {{2, 3, 0}, {3, 4, 0}, {4, 1, 0}, {4, 2, 1}}, false); break;
            case 3: print(4, {{1, 2, 0}, {1, 3, 0}, {1, 4, 0}}, false); break;
            case 4: print(2, {{1, 2, 1}}); break;
            case 5: print(2, {{2, 1, 0}}); break;
            case 6: print(4, {{2, 3, 0}, {3, 4, 0}, {4, 2, 0}, {1, 3, 1}}); break;
            case 7: print(7, {{2, 3, 0}, {3, 4, 0}, {4, 2, 0}, {5, 6, 0}, {6, 7, 0}, {7, 5, 0}, {1, 2, 1}, {4, 6, 1}, {7, 1, 0}}); break;
            case 8:
                for (int a = 1; a <= 5; ++a)
                    for (int b = 1; b <= 5; ++b)
                        if (a != b) e.push_back({a, b, 1});
                print(5, e);
                break;
            case 9: print(3, {{1, 2, 1}, {2, 1, 0}, {1, 3, 0}}); break;
            case 10:
                for (int v = 2; v < 8; ++v) e.push_back({v, v + 1, 0});
                for (int v = 2; v <= 8; ++v) e.push_back({1, v, 1});
                print(8, e);
                break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 100000, m = 100000, shape = (int)((seed - 1) % 4);
        if (shape == 0) { print(n, roads(n, m, true, 50)); return 0; }
        if (shape == 1) {  // good backward path, bad forward path: one long good cycle chain, deep contractions
            n = 50001;  // 2n - 3 = m - 1 roads
            vector<E> e;
            for (int v = 2; v <= n; ++v) e.push_back({v - 1, v, 1});
            for (int v = 3; v <= n; ++v) e.push_back({v, v - 1, 0});
            print(n, e);
            return 0;
        }
        if (shape == 2) {  // reachable except city n: answer -1, found only after most of the work
            vector<E> e = roads(n - 1, m - 1, true, 30);
            e.push_back({n, (int)rnd(1, n - 1), 0});
            print(n, e);
            return 0;
        }
        print(n, roads(n, m, true, 5));  // mostly good roads: a small answer
        return 0;
    }
    int n = (int)rnd(2, 7);
    int m = (int)rnd(1, min(n * (n - 1), 14));
    print(n, roads(n, m, rng() % 3 != 0, (int)rnd(10, 90)));
    return 0;
}
