// Test generator for CSES 1679 Course Schedule (1 <= n <= 10^5, 1 <= m <= 2 * 10^5, edges a -> b; random tests use
// a != b, edge case 10 is a self-loop, which the statement does not exclude).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then m edges "a b" (course a before b).
//   small  n <= 8, m <= 10; even seeds a DAG hidden behind shuffled ids, odd seeds random edges (cycles likely)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 2 * 10^5; shape by seed % 4: 0 random DAG, 1 a chain n -> n-1 -> ... -> 1 plus forward
//          chords (ids against the order), 2 a random DAG plus one back edge (IMPOSSIBLE), 3 a star from one course
// Edge cases:
//   1. n = 1, m = 0
//   2. n = 2, edge 1 -> 2
//   3. n = 2, edge 2 -> 1 (the order is against the ids)
//   4. n = 2, edges 1 -> 2 and 2 -> 1 (smallest cycle): IMPOSSIBLE
//   5. the CSES sample
//   6. n = 5, m = 0 (no constraint at all)
//   7. a chain 5 -> 4 -> 3 -> 2 -> 1
//   8. a cycle 1 -> 2 -> 3 -> 1 with a tail 3 -> 4 -> 5 and a free part 6 -> 7: IMPOSSIBLE
//   9. a diamond 1 -> 2, 1 -> 3, 2 -> 4, 3 -> 4 (a vertex with indegree 2)
//  10. a self-loop 2 -> 2 (the statement does not exclude a = b; "2 before 2" is a cycle): IMPOSSIBLE
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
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
        case 1: print(1, {}); return true;
        case 2: print(2, {{1, 2}}); return true;
        case 3: print(2, {{2, 1}}); return true;
        case 4: print(2, {{1, 2}, {2, 1}}); return true;
        case 5: print(5, {{1, 2}, {3, 1}, {4, 5}}); return true;
        case 6: print(5, {}); return true;
        case 7: print(5, {{5, 4}, {4, 3}, {3, 2}, {2, 1}}); return true;
        case 8: print(7, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {6, 7}}); return true;
        case 9: print(4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}}); return true;
        case 10: print(3, {{1, 2}, {2, 2}, {1, 3}}); return true;
    }
    return false;
}

// m edges that go forward in a hidden random order of 1..n (a DAG), a != b.
vector<pair<int, int>> random_dag(int n, int m, vector<int> &lab) {
    lab.assign(n + 1, 0);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    vector<pair<int, int>> e;
    for (int i = 0; i < m && n >= 2; ++i) {
        int a = rnd(1, n - 1), b = rnd(a + 1, n);
        e.push_back({lab[a], lab[b]});
    }
    return e;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> lab;
    if (mode == "max") {
        int n = 100000, m = 200000, shape = seed % 4;
        vector<pair<int, int>> e;
        if (shape == 0) e = random_dag(n, m, lab);
        if (shape == 1) {
            for (int v = n; v > 1; --v) e.push_back({v, v - 1});
            while ((int)e.size() < m) {
                int a = rnd(2, n), b = rnd(1, a - 1);
                e.push_back({a, b});
            }
        }
        if (shape == 2) {
            e = random_dag(n, m - 1, lab);
            e[0] = {lab[1], lab[n]};        // a forward edge first -> last of the hidden order ...
            e.push_back({lab[n], lab[1]});  // ... and its reverse: a 2-cycle, so IMPOSSIBLE
        }
        if (shape == 3) {
            for (int v = 2; v <= n; ++v) e.push_back({1, v});
            while ((int)e.size() < m) {
                int a = rnd(2, n - 1), b = rnd(a + 1, n);
                e.push_back({a, b});
            }
        }
        print(n, e);
        return 0;
    }
    int n = rnd(1, 8), m = rnd(0, 10);
    vector<pair<int, int>> e;
    if (seed % 2 == 0) e = random_dag(n, m, lab);
    else
        for (int i = 0; i < m && n >= 2; ++i) {
            int a = rnd(1, n), b = rnd(1, n - 1);
            if (b >= a) ++b;
            e.push_back({a, b});
        }
    print(n, e);
    return 0;
}
