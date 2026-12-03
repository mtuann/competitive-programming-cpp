// Test generator for CSES 1687 Company Queries I (1 <= n, q <= 2 * 10^5; the boss e_i of employee i = 2..n has
// 1 <= e_i <= i - 1; queries "x k", 1 <= x, k <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, a random tree rooted at 1 (each boss has a smaller id, as the statement says), q <= 12,
//          k is depth[x] - 1, depth[x], depth[x] + 1 or random in 1..n
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 200 000; shape by seed % 4: 0 random deep tree, 1 a chain 1 -> 2 -> ... -> n (depth n - 1),
//          2 a star (everybody under 1), 3 two chains of length n / 2 under 1 (odd and even ids);
//          k near depth[x] (both sides of the -1 border) or random
// Edge cases:
//   1. n = 1: the only query is "1 1", the director has no boss: -1
//   2. n = 2: every pair (x, k)
//   3. a chain 1 -> 2 -> ... -> 8: k = depth (answer 1), k = depth + 1 (-1), k = 1
//   4. a star: a leaf with k = 1 (answer 1) and k = 2 (-1)
//   5. a broom: a chain 1 -> 2 -> 3 -> 4 and the leaves 5..8 under 4
//   6. the CSES sample
//   7. a chain of 17: k = 16 = 2^4 (the top row of the table), k = 15 = 8 + 4 + 2 + 1, k = 17 (-1)
//   8. two chains of 8 under 1 (odd and even ids): k = depth, k = depth - 1, k = n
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
    for (auto [x, k] : qs) cout << x << ' ' << k << '\n';
}

vector<int> chain(int n) {  // 1 -> 2 -> ... -> n
    vector<int> boss(n + 1, 0);
    for (int i = 2; i <= n; ++i) boss[i] = i - 1;
    return boss;
}

vector<int> two_chains(int n) {  // 1 -> 2 -> 4 -> 6 -> ... and 1 -> 3 -> 5 -> ...
    vector<int> boss(n + 1, 0);
    for (int v = 2; v <= n; ++v) boss[v] = (v <= 3 ? 1 : v - 2);
    return boss;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {0, 0}, {{1, 1}}); return true;
        case 2: print(2, {0, 0, 1}, {{1, 1}, {1, 2}, {2, 1}, {2, 2}}); return true;
        case 3: print(8, chain(8), {{8, 7}, {8, 8}, {8, 1}, {5, 4}, {5, 5}, {1, 3}}); return true;
        case 4: print(6, {0, 0, 1, 1, 1, 1, 1}, {{4, 1}, {4, 2}, {1, 1}, {6, 6}}); return true;
        case 5: print(8, {0, 0, 1, 2, 3, 4, 4, 4, 4}, {{8, 4}, {8, 5}, {7, 1}, {5, 3}, {6, 2}}); return true;
        case 6: print(5, {0, 0, 1, 1, 3, 3}, {{4, 1}, {4, 2}, {4, 3}}); return true;
        case 7: print(17, chain(17), {{17, 16}, {17, 15}, {17, 17}, {17, 8}, {16, 15}}); return true;
        case 8: print(17, two_chains(17), {{16, 8}, {16, 7}, {17, 8}, {17, 9}, {17, 17}, {16, 1}}); return true;
    }
    return false;
}

// A random tree rooted at 1 where employee v gets a random boss in 1..v - 1; `deep` prefers recent bosses
// (long paths).
vector<int> random_tree(int n, bool deep) {
    vector<int> boss(n + 1, 0);
    for (int v = 2; v <= n; ++v) boss[v] = deep ? rnd(max(1, v - 3), v - 1) : rnd(1, v - 1);
    return boss;
}

vector<int> depths(int n, const vector<int> &boss) {  // bosses have smaller ids
    vector<int> d(n + 1, 0);
    for (int v = 2; v <= n; ++v) d[v] = d[boss[v]] + 1;
    return d;
}

vector<pair<int, int>> random_queries(int n, int q, const vector<int> &boss) {
    vector<int> d = depths(n, boss);
    vector<pair<int, int>> qs(q);
    for (auto &[x, k] : qs) {
        x = rnd(1, n);
        int t = rnd(0, 3);
        k = t == 3 ? rnd(1, n) : d[x] - 1 + t;  // just above, at and just past the director
        k = min(max(k, 1), n);
    }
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
        print(n, boss, random_queries(n, q, boss));
        return 0;
    }
    int n = rnd(1, 12);
    vector<int> boss = random_tree(n, rnd(0, 1));
    print(n, boss, random_queries(n, rnd(1, 12), boss));
    return 0;
}
