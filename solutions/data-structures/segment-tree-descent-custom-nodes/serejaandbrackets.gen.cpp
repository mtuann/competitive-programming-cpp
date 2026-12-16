// Test generator for CF 380C Sereja and Brackets (1 <= n <= 1e6, 1 <= m <= 1e5, 1 <= l <= r <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints s, m, then m lines l r.
//   small  n <= 12, m <= 10, random brackets
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6, m = 1e5; shape by seed % 3: 0 random brackets and random ranges, 1 "((...))" fully nested
//          with ranges around the middle, 2 ")))...(((" (no pair at all) with full ranges
// Edge cases:
//   1. n = 1, "(" (answer 0)
//   2. the sample of the statement
//   3. ")(" : the wrong order gives no pair (answer 0 for [1, 2])
//   4. "()()()()()" with every prefix range
//   5. "(((((" then ")))))": the matching crosses the middle of the tree
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const string &s, const vector<pair<int, int>> &qs) {
    string o = s + "\n" + to_string(qs.size()) + "\n";
    for (auto [l, r] : qs) o += to_string(l) + " " + to_string(r) + "\n";
    cout << o;
}

vector<pair<int, int>> all_ranges(int n) {
    vector<pair<int, int>> qs;
    for (int l = 1; l <= n; ++l)
        for (int r = l; r <= n; ++r) qs.push_back({l, r});
    return qs;
}

bool edge(int c) {
    switch (c) {
        case 1: print("(", {{1, 1}}); return true;
        case 2: print("())(())(())(", {{1, 1}, {2, 3}, {1, 2}, {1, 12}, {8, 12}, {5, 11}, {2, 10}}); return true;
        case 3: print(")(", all_ranges(2)); return true;
        case 4: { vector<pair<int, int>> qs; for (int r = 1; r <= 10; ++r) qs.push_back({1, r}); print("()()()()()", qs); return true; }
        case 5: print("((((()))))", all_ranges(10)); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    string s;
    vector<pair<int, int>> qs;
    if (mode == "max") {
        const int N = 1000000, M = 100000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) s += rnd(0, 1) ? '(' : ')';
            else if (shape == 1) s += i < N / 2 ? '(' : ')';
            else s += i < N / 2 ? ')' : '(';
        }
        for (int k = 0; k < M; ++k) {
            int l, r;
            if (shape == 0) { l = rnd(1, N); r = rnd(1, N); if (l > r) swap(l, r); }
            else if (shape == 1) { l = rnd(1, N / 2); r = rnd(N / 2 + 1, N); }
            else { l = 1; r = N; }
            qs.push_back({l, r});
        }
    } else {
        int n = rnd(1, 12), m = rnd(1, 10);
        for (int i = 0; i < n; ++i) s += rnd(0, 1) ? '(' : ')';
        for (int k = 0; k < m; ++k) {
            int l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            qs.push_back({l, r});
        }
    }
    print(s, qs);
    return 0;
}
