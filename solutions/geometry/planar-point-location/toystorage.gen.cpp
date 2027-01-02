// Test generator for POJ 2398 (Toy Storage): a box with upper-left corner (x1, y1) and lower-right corner (x2, y2), y1 > y2, n partitions
// that do not touch, m toys inside the box or on its border and not on a partition. The input ends with a 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..3 boxes with n, m <= 7, x from -12 to 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    2 boxes with n = m = 1000; slanted partitions, coordinates up to about 1e6 (the statement gives no bound)
// Edge cases:
//   1. the official sample
//   2. one partition, toys on both sides of it at the height of its ends
//   3. toys on the four corners and the sides of the box (they count)
//   4. partitions that lean in turn left and right (the order at the top is the order at the bottom, the gaps are not parallel)
//   5. negative coordinates
//   6. the partitions are not sorted in the input, and two toys are at the same place
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void box(ll x1, ll y1, ll x2, ll y2, const vector<P> &part, const vector<P> &toys) {
    cout << part.size() << ' ' << toys.size() << ' ' << x1 << ' ' << y1 << ' ' << x2 << ' ' << y2 << '\n';
    for (auto &[a, b] : part) cout << a << ' ' << b << '\n';
    for (auto &[a, b] : toys) cout << a << ' ' << b << '\n';
}

void random_box(int n, int m, ll x1, ll x2, ll y2, ll y1) {
    vector<P> part;
    set<ll> a, b;
    while ((int)a.size() < n) a.insert(rnd(x1, x2));
    while ((int)b.size() < n) b.insert(rnd(x1, x2));
    for (auto i = a.begin(), j = b.begin(); i != a.end(); ++i, ++j) part.push_back({*i, *j});
    vector<P> toys;
    while ((int)toys.size() < m) {
        P t{rnd(x1, x2), rnd(y2, y1)};
        bool ok = true;
        for (auto &[u, l] : part) ok = ok && (u - l) * (t.second - y2) != (y1 - y2) * (t.first - l);
        if (ok) toys.push_back(t);
    }
    shuffle(part.begin(), part.end(), rng);
    box(x1, y1, x2, y2, part, toys);
}

bool edge(int c) {
    switch (c) {
        case 1: box(0, 10, 100, 0, {{20, 20}, {80, 80}, {60, 60}, {40, 40}}, {{5, 10}, {15, 10}, {95, 10}, {25, 10}, {65, 10}, {75, 10}, {35, 10}, {45, 10}, {55, 10}, {85, 10}}); box(0, 10, 60, 0, {{4, 3}, {15, 30}, {3, 1}, {6, 8}, {10, 10}}, {{2, 1}, {2, 8}, {1, 5}, {5, 5}, {40, 10}, {7, 9}}); return true;
        case 2: box(0, 4, 10, 0, {{3, 7}}, {{2, 4}, {4, 4}, {6, 0}, {8, 0}, {4, 2}, {6, 2}}); return true;
        case 3: box(0, 4, 10, 0, {{3, 3}, {6, 7}}, {{0, 0}, {0, 4}, {10, 0}, {10, 4}, {0, 2}, {5, 4}, {5, 0}, {10, 1}}); return true;
        case 4: box(0, 10, 40, 0, {{1, 9}, {10, 11}, {20, 12}, {21, 30}, {39, 31}}, {{2, 9}, {9, 9}, {9, 1}, {19, 9}, {13, 1}, {22, 5}, {29, 1}, {30, 9}, {38, 1}}); return true;
        case 5: box(-10, -1, -2, -9, {{-8, -7}, {-5, -6}}, {{-9, -5}, {-6, -5}, {-3, -5}, {-10, -9}}); return true;
        case 6: box(0, 2, 30, 0, {{9, 12}, {3, 11}, {1, 10}}, {{2, 2}, {10, 1}, {10, 1}, {29, 1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        if (!edge((int)seed)) return 3;
    } else if (mode == "max") {
        for (int t = 0; t < 2; ++t) random_box(1000, 1000, -rnd(500000, 1000000), rnd(500000, 1000000), -rnd(1, 1000000), rnd(0, 1000000));
    } else {
        for (int t = rnd(1, 3); t > 0; --t) {
            ll lo = rnd(-12, 0), y = rnd(-5, 5);
            random_box(rnd(1, 7), rnd(1, 7), lo, lo + rnd(8, 12), y, y + rnd(1, 8));
        }
    }
    cout << "0\n";
    return 0;
}
