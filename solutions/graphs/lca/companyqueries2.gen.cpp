// Test generator for CSES 1688 Company Queries II (1 <= n, q <= 2 * 10^5; the boss e_i of employee i = 2..n has
// 1 <= e_i <= i - 1, as the statement says; queries "a b").
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, a random tree rooted at 1 (each boss has a smaller id), q <= 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 200 000; shape by seed % 4: 0 random tree, 1 a chain 1 -> 2 -> ... -> n (depth n - 1),
//          2 a star (everybody under 1), 3 two interleaved chains of length n / 2 under 1 (even and odd ids)
// Edge cases:
//   1. n = 1: the only query is "1 1"
//   2. n = 2: every pair, both orders
//   3. a = b, and a is the boss of b
//   4. a star: two leaves (LCA = 1) and a leaf with the root
//   5. a chain 1 -> 2 -> ... -> 8: one employee is always the other's boss (early return after lifting)
//   6. two branches of different depth with interleaved ids: 1-2-4-6-8 and 1-3-5-7
//   7. the CSES sample
//   8. two chains of 8 under 1 (depth difference 7 = 4 + 2 + 1, LCA = 1) and their middles
//   9. a chain 1-2-3-4-6-7 and the leaf 5 under 1: lca(7, 5) lifts by 4, the top row (one row short answers 2)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<int> &boss, const vector<pair<int, int>> &qs) {  // boss[2..n]
    cout << n << ' ' << qs.size() << '\n';
    for (int i = 2; i <= n; ++i) cout << boss[i] << (i < n ? ' ' : '\n');
    if (n == 1) cout << '\n';
    for (auto [a, b] : qs) cout << a << ' ' << b << '\n';
}

vector<int> chain(int n) {  // 1 -> 2 -> ... -> n
    vector<int> boss(n + 1, 0);
    for (int i = 2; i <= n; ++i) boss[i] = i - 1;
    return boss;
}

vector<int> two_chains(int n) {  // 1 -> 2 -> 4 -> 6 -> ... and 1 -> 3 -> 5 -> ...
    vector<int> boss(n + 1, 0);
    for (int v = 2; v <= n; ++v) boss[v] = v - 2 >= 2 ? v - 2 : 1;
    return boss;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {0, 0}, {{1, 1}}); return true;
        case 2: print(2, {0, 0, 1}, {{1, 1}, {1, 2}, {2, 1}, {2, 2}}); return true;
        case 3: print(4, {0, 0, 1, 2, 3}, {{3, 3}, {2, 3}, {3, 2}, {4, 2}}); return true;
        case 4: print(6, {0, 0, 1, 1, 1, 1, 1}, {{2, 3}, {6, 4}, {5, 1}, {1, 5}}); return true;
        case 5: print(8, chain(8), {{8, 1}, {3, 7}, {8, 5}, {2, 8}}); return true;
        case 6: print(8, {0, 0, 1, 1, 2, 3, 4, 5, 6}, {{8, 7}, {6, 3}, {8, 4}, {2, 7}}); return true;
        case 7: print(5, {0, 0, 1, 1, 3, 3}, {{4, 5}, {2, 5}, {1, 4}}); return true;
        case 8: print(17, two_chains(17), {{2, 17}, {3, 16}, {9, 4}, {2, 3}, {17, 15}}); return true;
        case 9: print(7, {0, 0, 1, 2, 3, 1, 4, 6}, {{7, 5}, {5, 7}, {7, 2}, {6, 5}}); return true;
    }
    return false;
}

// A random tree rooted at 1: employee i gets a random boss among 1..i-1 (the statement's e_i <= i - 1);
// `deep` prefers recent bosses (long paths).
vector<int> random_tree(int n, bool deep) {
    vector<int> boss(n + 1, 0);
    for (int i = 2; i <= n; ++i) boss[i] = deep ? (int)rnd(max(1, i - 3), i - 1) : (int)rnd(1, i - 1);
    return boss;
}

vector<pair<int, int>> random_queries(int n, int q) {
    vector<pair<int, int>> qs(q);
    for (auto &[a, b] : qs) a = rnd(1, n), b = rnd(1, n);
    return qs;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000, q = 200000;
        int shape = seed % 4;
        vector<int> boss;
        if (shape == 0) boss = random_tree(n, true);
        if (shape == 1) boss = chain(n);
        if (shape == 2) boss.assign(n + 1, 1), boss[1] = 0;
        if (shape == 3) boss = two_chains(n);
        print(n, boss, random_queries(n, q));
        return 0;
    }
    int n = rnd(1, 12);
    print(n, random_tree(n, rnd(0, 1)), random_queries(n, rnd(1, 12)));
    return 0;
}
