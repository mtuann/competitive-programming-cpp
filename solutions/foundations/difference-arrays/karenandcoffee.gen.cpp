// Test generator for Codeforces 816B Karen and Coffee (1 <= k <= n <= 2e5, q <= 2e5, temperatures 1..2e5).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n k q", n recipes "l r", q questions "a b".
//   small  n, q <= 7, temperatures in 1..12 (readable); one test in four uses 199990..200000,
//          the top of the range, to catch a diff array that is one cell too short
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random ranges, 1 every recipe and question is
//          [1, 200000] with k = n, 2 random short ranges with k = 1
// Edge cases:
//   1. one recipe [1, 1], one question [1, 1] (answer 1)
//   2. one recipe and one question at the last temperature [200000, 200000] (answer 1)
//   3. one recipe and one question over the whole range [1, 200000] (answer 200000)
//   4. k = n = 3 with disjoint recipes: nothing is admissible (answer 0)
//   5. k = 2, recipes touch at one temperature: [1, 5] and [5, 9] (answer 1)
//   6. a question entirely outside every recipe (answer 0)
//   7. one-temperature questions on both ends of a recipe and just outside it (1 0 1 0)
//   8. k = n = 4, four recipes [1, 200000]; questions at the two ends and over everything
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using Seg = pair<int, int>;
void print(int k, const vector<Seg> &recipes, const vector<Seg> &questions) {
    cout << recipes.size() << ' ' << k << ' ' << questions.size() << '\n';
    for (auto [l, r] : recipes) cout << l << ' ' << r << '\n';
    for (auto [a, b] : questions) cout << a << ' ' << b << '\n';
}

Seg segment(int lo, int hi) {
    int a = rnd(lo, hi), b = rnd(lo, hi);
    return a < b ? Seg{a, b} : Seg{b, a};
}

bool edge(int c) {
    const int T = 200000;
    switch (c) {
        case 1: print(1, {{1, 1}}, {{1, 1}}); return true;
        case 2: print(1, {{T, T}}, {{T, T}}); return true;
        case 3: print(1, {{1, T}}, {{1, T}}); return true;
        case 4: print(3, {{1, 2}, {3, 4}, {5, 6}}, {{1, 6}}); return true;
        case 5: print(2, {{1, 5}, {5, 9}}, {{1, 9}}); return true;
        case 6: print(1, {{4, 4}, {4, 4}, {4, 4}}, {{1, 3}, {5, 9}}); return true;
        case 7: print(1, {{3, 7}}, {{7, 7}, {8, 8}, {3, 3}, {2, 2}}); return true;
        case 8: print(4, {{1, T}, {1, T}, {1, T}, {1, T}}, {{1, 1}, {T, T}, {1, T}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Seg> recipes, questions;
    int k;
    if (mode == "max") {
        const int N = 200000, T = 200000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) {
            if (shape == 1) {
                recipes.push_back({1, T});
                questions.push_back({1, T});
            } else if (shape == 2) {
                int l = rnd(1, T - 10);
                recipes.push_back({l, l + (int)rnd(0, 10)});
                questions.push_back(segment(1, T));
            } else {
                recipes.push_back(segment(1, T));
                questions.push_back(segment(1, T));
            }
        }
        k = shape == 0 ? rnd(1, N) : shape == 1 ? N : 1;
    } else {
        int n = rnd(1, 7), q = rnd(1, 7);
        k = rnd(1, n);
        bool top = rnd(0, 3) == 0;
        int lo = top ? 199990 : 1, hi = top ? 200000 : 12;
        for (int i = 0; i < n; ++i) recipes.push_back(segment(lo, hi));
        for (int i = 0; i < q; ++i) questions.push_back(segment(lo, hi));
    }
    print(k, recipes, questions);
    return 0;
}
