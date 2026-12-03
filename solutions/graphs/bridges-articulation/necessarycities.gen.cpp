// Test generator for CSES 2077 Necessary Cities (2 <= n <= 1e5, 1 <= m <= 2e5, connected, no self-loops,
// no repeated roads). Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b".
//   small  n <= 8: a random spanning tree plus 0..4 random extra roads, labels shuffled
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 4: 0 random tree + random roads up to m = 2e5 (few cut cities),
//          1 one long path with shuffled labels (99 998 cut cities, DFS depth 1e5), 2 a chain of cycles of
//          length 3..10 joined by bridges, 3 a random tree plus 1000 extra roads (many cut cities)
// Edge cases:
//   1. n = 2, the single road 1 - 2 (no necessary city: removing one leaves one city)
//   2. a triangle (none)
//   3. a path 5 - 4 - 3 - 2 - 1 listed from the far end (2, 3, 4)
//   4. a star centered at 1 (the DFS root has four children: 1 is necessary)
//   5. a star centered at 3 (the DFS root 1 is a leaf; only 3)
//   6. a bowtie: triangles 1-2-3 and 3-4-5 (3, found by low[child] = tin[3], the >= case)
//   7. two triangles joined by the road 3 - 4 (3 and 4)
//   8. a 6-cycle with a pendant city 7 at city 4 (4)
//   9. the page's worked example (2, 3, 4, 5; the root 1 has one DFS child and is not necessary)
//  10. the complete graph on 5 cities (none)
//  11. a triangle 1-2-3 plus the pendant road 1 - 4 (the root 1 has two children: 1)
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
        case 3: print(5, {{5, 4}, {4, 3}, {3, 2}, {2, 1}}); return true;
        case 4: print(5, {{1, 2}, {1, 3}, {1, 4}, {1, 5}}); return true;
        case 5: print(5, {{3, 1}, {3, 2}, {3, 4}, {3, 5}}); return true;
        case 6: print(5, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}}); return true;
        case 7: print(6, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 6}, {6, 4}}); return true;
        case 8: print(7, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 1}, {4, 7}}); return true;
        case 9: print(8, {{1, 3}, {3, 5}, {5, 1}, {3, 2}, {2, 6}, {6, 8}, {8, 2}, {5, 4}, {4, 7}}); return true;
        case 10: {
            vector<pair<int, int>> e;
            for (int a = 1; a <= 5; ++a)
                for (int b = a + 1; b <= 5; ++b) e.push_back({a, b});
            print(5, e);
            return true;
        }
        case 11: print(4, {{1, 2}, {2, 3}, {3, 1}, {1, 4}}); return true;
    }
    return false;
}

// Relabels with a random permutation, shuffles the roads and the direction of each line.
void shuffledPrint(int n, vector<pair<int, int>> e) {
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    shuffle(p.begin() + 1, p.end(), rng);
    for (auto &[a, b] : e) {
        a = p[a], b = p[b];
        if (rng() % 2) swap(a, b);
    }
    shuffle(e.begin(), e.end(), rng);
    print(n, e);
}

void addRandom(int n, set<pair<int, int>> &used, vector<pair<int, int>> &e, long long want) {
    long long tries = 0;
    while ((long long)e.size() < want && tries++ < want * 20) {
        int a = rnd(1, n), b = rnd(1, n);
        if (a == b) continue;
        if (used.insert({min(a, b), max(a, b)}).second) e.push_back({a, b});
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n = mode == "max" ? 100000 : (int)rnd(2, 8);
    int shape = mode == "max" ? seed % 4 : 0;
    set<pair<int, int>> used;
    vector<pair<int, int>> e;
    if (shape == 1) {
        for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
    } else if (shape == 2) {
        int v = 1;  // cycles v .. v+len-1, then a bridge to the next cycle
        while (v < n) {
            int len = min<long long>(rnd(3, 10), n - v + 1);
            if (len >= 2)
                for (int i = 0; i < len; ++i) {
                    int a = v + i, b = v + (i + 1) % len;
                    if (len == 2 && i == 1) break;
                    e.push_back({a, b});
                }
            if (v + len <= n) e.push_back({v + len - 1, v + len});
            v += len;
        }
    } else {
        for (int v = 2; v <= n; ++v) {
            int p = rnd(1, v - 1);
            used.insert({p, v});
            e.push_back({p, v});
        }
        long long extra = mode == "max" ? (shape == 0 ? 200000 : n - 1 + 1000) : n - 1 + rnd(0, 4);
        addRandom(n, used, e, min<long long>(extra, 1LL * n * (n - 1) / 2));
    }
    shuffledPrint(n, e);
    return 0;
}
