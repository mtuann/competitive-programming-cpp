// Test generator for CSES 1691 Mail Delivery (2 <= n <= 1e5, 1 <= m <= 2e5, no self-loops, no repeated
// streets). Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b".
//   small  n <= 6, m <= 9: half the seeds a random closed walk from crossroad 1 (an Eulerian cycle exists
//          when the walk repeats no street), the other half a random simple graph (usually IMPOSSIBLE)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m close to 2e5; shape by seed % 3: 0 random cycles through crossroad 1's component
//          (route exists, labels shuffled), 1 one Hamiltonian cycle plus random cycles, then two streets
//          swapped to make two odd degrees (IMPOSSIBLE by parity), 2 every degree even but the streets
//          split into two halves (IMPOSSIBLE by connectivity: route.size() != m + 1)
// Edge cases:
//   1. n = 2, the single street 1 - 2 (odd degrees: IMPOSSIBLE)
//   2. the triangle 1 - 2 - 3
//   3. crossroad 1 isolated, a triangle 2 - 3 - 4 (every degree even, but the route must start at 1: IMPOSSIBLE)
//   4. two separate triangles 1-2-3 and 4-5-6 (every degree even, disconnected: IMPOSSIBLE)
//   5. a bowtie centered at 1: triangles 1-2-3 and 1-4-5
//   6. a bowtie centered at 3 (crossroad 1 is not the center)
//   7. the complete graph on 5 crossroads (every degree 4)
//   8. a path 1 - 2 - 3 (two odd degrees: an Eulerian path but no cycle: IMPOSSIBLE)
//   9. the page's worked example (6 crossroads, 9 streets; Hierholzer splices a second cycle)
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

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(3, {{1, 2}, {2, 3}, {3, 1}}); return true;
        case 3: print(4, {{2, 3}, {3, 4}, {4, 2}}); return true;
        case 4: print(6, {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}}); return true;
        case 5: print(5, {{1, 2}, {2, 3}, {3, 1}, {1, 4}, {4, 5}, {5, 1}}); return true;
        case 6: print(5, {{3, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 3}}); return true;
        case 7: {
            vector<pair<int, int>> e;
            for (int a = 1; a <= 5; ++a)
                for (int b = a + 1; b <= 5; ++b) e.push_back({a, b});
            print(5, e);
            return true;
        }
        case 8: print(3, {{1, 2}, {2, 3}}); return true;
        case 9: print(6, {{1, 2}, {2, 3}, {3, 1}, {2, 4}, {4, 5}, {5, 2}, {3, 5}, {5, 6}, {6, 3}}); return true;
    }
    return false;
}

set<pair<int, int>> used;
bool add(vector<pair<int, int>> &e, int a, int b) {
    if (a == b || !used.insert({min(a, b), max(a, b)}).second) return false;
    e.push_back({a, b});
    return true;
}

// Adds a cycle through `len` distinct random vertices of [lo, hi] when none of its streets exists yet.
void addCycle(vector<pair<int, int>> &e, int lo, int hi, int len, int must = 0) {
    vector<int> c;
    set<int> in;
    if (must) c.push_back(must), in.insert(must);
    while ((int)c.size() < len) {
        int v = rnd(lo, hi);
        if (in.insert(v).second) c.push_back(v);
    }
    for (int i = 0; i < len; ++i) {
        int a = c[i], b = c[(i + 1) % len];
        if (used.count({min(a, b), max(a, b)})) return;
    }
    for (int i = 0; i < len; ++i) add(e, c[i], c[(i + 1) % len]);
}

void shuffledPrint(int n, vector<pair<int, int>> e, bool keepOne) {
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    shuffle(p.begin() + (keepOne ? 2 : 1), p.end(), rng);  // crossroad 1 keeps its label when asked
    for (auto &[a, b] : e) {
        a = p[a], b = p[b];
        if (rng() % 2) swap(a, b);
    }
    shuffle(e.begin(), e.end(), rng);
    print(n, e);
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> e;
    if (mode == "small") {
        int n = rnd(2, 6);
        if (seed % 2) {  // a closed walk from 1; give up on a step that would repeat a street
            int v = 1, len = rnd(2, 9);
            for (int i = 0; i < len; ++i) {
                int w = rnd(1, n);
                if (i == len - 1) w = 1;
                if (add(e, v, w)) v = w;
            }
            if (e.empty()) add(e, 1, 2);
        } else {
            int m = rnd(1, min(9, n * (n - 1) / 2));
            while ((int)e.size() < m) add(e, rnd(1, n), rnd(1, n));
        }
        print(n, e);
        return 0;
    }
    int n = 100000, shape = seed % 3;
    const int M = 200000;
    if (shape == 0) {
        while ((int)e.size() < M - 20) addCycle(e, 1, n, min<long long>(rnd(3, 2000), M - 10 - e.size()), 1);
    } else if (shape == 1) {
        vector<int> p(n);
        for (int i = 0; i < n; ++i) p[i] = i + 1;
        shuffle(p.begin(), p.end(), rng);
        for (int i = 0; i < n; ++i) add(e, p[i], p[(i + 1) % n]);
        while ((int)e.size() < M - 20) addCycle(e, 1, n, min<long long>(rnd(3, 2000), M - 10 - e.size()));
        e.pop_back();  // remove one street: its two ends get odd degree
    } else {
        while ((int)e.size() < M / 2 - 20) addCycle(e, 1, n / 2, rnd(3, 2000), 1);
        while ((int)e.size() < M - 20) addCycle(e, n / 2 + 1, n, rnd(3, 2000), n / 2 + 1);
    }
    shuffledPrint(n, e, true);
    return 0;
}
