// Stress test: for_each_permutation vs std::next_permutation filtered by the same prune rule.
#define main template_demo_main
#include "backtracking-permutations.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

// A full permutation is accepted by brute force iff ok() accepts every one of its prefixes.
static bool all_prefixes_ok(const Prefix &perm, const OkFn &ok) {
    Prefix p;
    for (int v : perm) {
        if (!ok(p, v)) return false;
        p.push_back(v);
    }
    return true;
}

static void compare(int n, const OkFn &ok) {
    vector<Prefix> got;
    long long count = for_each_permutation(n, ok, [&](const Prefix &p) { got.push_back(p); });
    vector<Prefix> expect;
    Prefix perm(n);
    for (int i = 0; i < n; ++i) perm[i] = i;
    do {
        if (all_prefixes_ok(perm, ok)) expect.push_back(perm);
    } while (next_permutation(perm.begin(), perm.end()));
    assert(count == static_cast<long long>(got.size()));
    assert(got == expect);  // same set, same (lexicographic) order
}

int main() {
    // Edge cases: n = 0 has exactly one (empty) permutation; n = 1 has one.
    assert(for_each_permutation(0, [](const Prefix &, int) { return true; }, [](const Prefix &p) { assert(p.empty()); }) == 1);
    compare(1, [](const Prefix &, int) { return true; });

    // No pruning: all n! permutations in lexicographic order.
    for (int n = 0; n <= 7; ++n) compare(n, [](const Prefix &, int) { return true; });

    // Queens: known counts 1, 0, 0, 2, 10, 4, 40, 92 for n = 1..8, and the page's 4 x 4 example.
    auto queens = [](const Prefix &p, int c) {
        int r = static_cast<int>(p.size());
        for (int pr = 0; pr < r; ++pr)
            if (p[pr] - pr == c - r || p[pr] + pr == c + r) return false;
        return true;
    };
    long long known[] = {1, 1, 0, 0, 2, 10, 4, 40, 92};
    for (int n = 0; n <= 8; ++n) assert(for_each_permutation(n, queens, [](const Prefix &) {}) == known[n]);
    for (int n = 1; n <= 7; ++n) compare(n, queens);
    {
        vector<Prefix> sols;
        for_each_permutation(4, queens, [&](const Prefix &p) { sols.push_back(p); });
        assert((sols == vector<Prefix>{{1, 3, 0, 2}, {2, 0, 3, 1}}));
    }

    // Random prune rules that depend on the whole prefix: forbidden (position, value) cells and
    // forbidden adjacent pairs (last value, next value).
    mt19937 rng(20261201);
    for (int round = 0; round < 300; ++round) {
        int n = 1 + rng() % 7;
        vector<vector<char>> bad_cell(n, vector<char>(n)), bad_pair(n, vector<char>(n));
        int density = rng() % 4;  // 0: nothing forbidden ... 3: a lot forbidden
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) {
                bad_cell[i][j] = static_cast<int>(rng() % 8) < density;
                bad_pair[i][j] = static_cast<int>(rng() % 8) < density;
            }
        compare(n, [&](const Prefix &p, int v) {
            int k = static_cast<int>(p.size());
            if (bad_cell[k][v]) return false;
            return p.empty() || !bad_pair[p.back()][v];
        });
    }
    cout << "backtracking-permutations: ok\n";
    return 0;
}
