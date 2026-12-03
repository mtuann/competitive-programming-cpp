// Test generator for CSES 1138 Path Queries (1 <= n, q <= 2 * 10^5, values 1..10^9, root 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n q, the values, n - 1 edges, q queries
// ("1 s x" = set the value of s to x, "2 s" = sum of the values on the path from the root 1 to s).
//   small  n <= 10, q <= 10, values <= 20 (sometimes 10^9), a random tree with shuffled ids, edges in random direction
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 200 000; shape by seed % 4: 0 random tree, 1 a chain 1 - 2 - ... - n (depth n - 1),
//          2 a star around 1, 3 a chain with decreasing ids 1 - n - (n-1) - ... - 2; half updates, half sums
// Edge cases:
//   1. n = 1 (query, update, query)
//   2. n = 2, the edge given as "2 1"
//   3. a star: every vertex joined to 1
//   4. a chain 1 - 2 - 3 - 4 - 5 - 6, a sum for every vertex (the subtree of 6 ends at n: D[n + 1])
//   5. a chain with decreasing ids 1 - 6 - 5 - 4 - 3 - 2 (a parent with a larger id than its child)
//   6. the CSES sample
//   7. values 10^9 on a chain of 8: path sums up to 8 * 10^9 overflow int
//   8. the root 1 is a leaf of the unrooted tree; edges written child first
//   9. updates that set the same value again, and several updates of one vertex in a row
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Test {
    int n;
    vector<long long> val;               // val[1..n]
    vector<pair<int, int>> edges;
    vector<vector<long long>> queries;   // {1, s, x} or {2, s}
};

void print(const Test &t) {
    cout << t.n << ' ' << t.queries.size() << '\n';
    for (int v = 1; v <= t.n; ++v) cout << t.val[v] << (v < t.n ? ' ' : '\n');
    for (auto [a, b] : t.edges) cout << a << ' ' << b << '\n';
    for (auto &q : t.queries) {
        for (size_t i = 0; i < q.size(); ++i) cout << q[i] << (i + 1 < q.size() ? ' ' : '\n');
    }
}

Test make(int n, vector<long long> val, vector<pair<int, int>> edges, vector<vector<long long>> queries) {
    val.insert(val.begin(), 0);
    return {n, val, edges, queries};
}

vector<vector<long long>> sums_of_all(int n) {
    vector<vector<long long>> q;
    for (int v = 1; v <= n; ++v) q.push_back({2, v});
    return q;
}

bool edge(int c) {
    switch (c) {
        case 1: print(make(1, {5}, {}, {{2, 1}, {1, 1, 7}, {2, 1}})); return true;
        case 2: print(make(2, {3, 4}, {{2, 1}}, {{2, 1}, {2, 2}, {1, 2, 10}, {2, 1}})); return true;
        case 3: print(make(6, {1, 2, 3, 4, 5, 6}, {{1, 2}, {3, 1}, {1, 4}, {5, 1}, {1, 6}}, {{2, 1}, {2, 4}, {1, 1, 100}, {2, 1}, {2, 6}})); return true;
        case 4: print(make(6, {1, 2, 3, 4, 5, 6}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}}, sums_of_all(6))); return true;
        case 5: {
            auto q = sums_of_all(6);
            q.push_back({1, 2, 50});
            for (int v = 1; v <= 6; ++v) q.push_back({2, v});
            print(make(6, {1, 2, 3, 4, 5, 6}, {{1, 6}, {6, 5}, {5, 4}, {4, 3}, {3, 2}}, q));
            return true;
        }
        case 6: print(make(5, {4, 2, 5, 2, 1}, {{1, 2}, {1, 3}, {3, 4}, {3, 5}}, {{2, 4}, {1, 3, 2}, {2, 4}})); return true;
        case 7: {
            vector<pair<int, int>> e;
            for (int v = 1; v < 8; ++v) e.push_back({v, v + 1});
            auto q = sums_of_all(8);
            q.push_back({1, 8, 1000000000});
            q.push_back({1, 1, 1});
            q.push_back({2, 1});
            print(make(8, vector<long long>(8, 1000000000), e, q));
            return true;
        }
        case 8: print(make(5, {7, 1, 2, 3, 4}, {{2, 1}, {3, 2}, {4, 2}, {5, 4}}, sums_of_all(5))); return true;
        case 9: print(make(4, {1, 2, 3, 4}, {{1, 2}, {2, 3}, {2, 4}}, {{1, 3, 3}, {2, 2}, {1, 3, 9}, {1, 3, 1}, {1, 3, 8}, {2, 1}, {2, 3}})); return true;
    }
    return false;
}

// A random tree on labels 1..n: vertex k (in a random order) gets a random earlier vertex as neighbour.
vector<pair<int, int>> random_tree(int n) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<pair<int, int>> e;
    for (int k = 1; k < n; ++k) {
        int a = lab[k], b = lab[rnd(max(0, k - 3 - (int)rnd(0, k)), k - 1)];
        if (rng() % 2) swap(a, b);
        e.push_back({a, b});
    }
    return e;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, q;
    long long vmax;
    vector<pair<int, int>> e;
    if (mode == "max") {
        n = q = 200000;
        vmax = 1000000000;
        int shape = seed % 4;
        if (shape == 0) e = random_tree(n);
        for (int v = 2; v <= n; ++v) {
            if (shape == 1) e.push_back({v - 1, v});
            if (shape == 2) e.push_back({1, v});
            if (shape == 3) e.push_back({v == n ? 1 : v + 1, v});
        }
    } else {
        n = rnd(1, 10);
        q = rnd(1, 10);
        vmax = rng() % 5 == 0 ? 1000000000 : 20;
        e = random_tree(n);
    }
    Test t;
    t.n = n;
    t.val.assign(n + 1, 0);
    for (int v = 1; v <= n; ++v) t.val[v] = rnd(1, vmax);
    t.edges = e;
    for (int i = 0; i < q; ++i) {
        if (i + 1 == q || rng() % 2) t.queries.push_back({2, rnd(1, n)});
        else t.queries.push_back({1, rnd(1, n), rnd(1, vmax)});
    }
    print(t);
    return 0;
}
