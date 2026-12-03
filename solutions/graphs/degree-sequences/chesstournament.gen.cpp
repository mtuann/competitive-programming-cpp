// Test generator for CSES 1697 Chess Tournament (1 <= n <= 10^5, x_i >= 0, x_1 + ... + x_n <= 2 * 10^5).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1 .. x_n.
//   small  n <= 6; half of the seeds take the degrees of a random graph (graphic, shuffled), the other half random
//          values 0..n (mostly impossible); small enough for the brute force
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, sum up to 2 * 10^5; shape by seed % 4: 0 degrees of a random simple graph with 10^5 edges,
//          1 a star on all players plus one edge (one degree 99999), 2 a clique of 447 players (446 games each, the
//          rest 0), 3 200 players with 399 games and 39998 with 1 game (IMPOSSIBLE, but only the inequality for the
//          200 largest fails, so Havel-Hakimi works for a long time before it gets stuck)
// Edge cases:
//   1. n = 1, x = 0: zero games
//   2. n = 1, x = 1: a game needs two players (IMPOSSIBLE)
//   3. the CSES sample
//   4. 1 1 1: odd sum (IMPOSSIBLE)
//   5. all zero: zero games
//   6. 4 4 4 4 4: the complete graph K5
//   7. 3 3 1 1: even sum, every x_i < n, still IMPOSSIBLE (Erdos-Gallai fails at k = 2)
//   8. 1 1 2 2: graphic, but pairing player 1 with player 2 (the next by index) gets stuck
//   9. 4 1 1 1 1: a star
//  10. 3 3 2 0: player 4 can play nobody, so players 1, 2 cannot reach 3 (IMPOSSIBLE)
//  11. 3 1 2: a degree >= n (IMPOSSIBLE)
//  12. 2 2 2 2: the 4-cycle; sorting only once (not again after every round) gets stuck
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

void print(const vector<int> &x) {  // x[1..n]
    int n = (int)x.size() - 1;
    cout << n << '\n';
    for (int i = 1; i <= n; ++i) cout << x[i] << (i < n ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print({0, 0}); return true;
        case 2: print({0, 1}); return true;
        case 3: print({0, 1, 3, 2, 0, 2}); return true;
        case 4: print({0, 1, 1, 1}); return true;
        case 5: print({0, 0, 0, 0, 0, 0}); return true;
        case 6: print({0, 4, 4, 4, 4, 4}); return true;
        case 7: print({0, 3, 3, 1, 1}); return true;
        case 8: print({0, 1, 1, 2, 2}); return true;
        case 9: print({0, 4, 1, 1, 1, 1}); return true;
        case 10: print({0, 3, 3, 2, 0}); return true;
        case 11: print({0, 3, 1, 2}); return true;
        case 12: print({0, 2, 2, 2, 2}); return true;
    }
    return false;
}

// degrees of a random simple graph with about m edges on vertices 1..n
vector<int> random_graph(int n, long long m) {
    vector<int> x(n + 1, 0);
    set<pair<int, int>> used;
    long long limit = 1LL * n * (n - 1) / 2;
    m = min(m, limit);
    while ((long long)used.size() < m) {
        int u = rnd(1, n), v = rnd(1, n);
        if (u == v) continue;
        if (u > v) swap(u, v);
        if (used.insert({u, v}).second) ++x[u], ++x[v];
    }
    return x;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 100000, shape = seed % 4;
        vector<int> x(n + 1, 0);
        if (shape == 0) x = random_graph(n, 100000);
        if (shape == 1) {
            for (int v = 2; v <= n; ++v) ++x[1], ++x[v];
            ++x[2], ++x[3];  // the edge 2-3; total 10^5 games
        }
        if (shape == 2)
            for (int v = 1; v <= 447; ++v) x[v] = 446;
        if (shape == 3) {  // Erdos-Gallai fails only at k = 200: 200 * 399 > 200 * 199 + 39998
            for (int v = 1; v <= 200; ++v) x[v] = 399;
            for (int v = 201; v <= 200 + 39998; ++v) x[v] = 1;
        }
        if (shape != 2) {  // shuffle the players (the clique stays at the front)
            vector<int> body(x.begin() + 1, x.end());
            shuffle(body.begin(), body.end(), rng);
            copy(body.begin(), body.end(), x.begin() + 1);
        }
        print(x);
        return 0;
    }
    int n = rnd(1, 6);
    vector<int> x(n + 1, 0);
    if (seed % 2 == 0) {
        x = random_graph(n, rnd(0, 1LL * n * (n - 1) / 2));
        vector<int> body(x.begin() + 1, x.end());
        shuffle(body.begin(), body.end(), rng);
        copy(body.begin(), body.end(), x.begin() + 1);
    } else {
        for (int i = 1; i <= n; ++i) x[i] = rnd(0, n);
    }
    print(x);
    return 0;
}
