// Test generator for CSES 1651 Range Update Queries (n, q <= 2e5, values and u <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", x_1 .. x_n, then q lines
// "1 a b u" (add u to x_a..x_b) or "2 k" (print x_k).
//   small  n <= 8, q <= 10 (readable); one test in three uses values up to 1e9 (sums overflow int)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random mix, 1 every update covers [1, n] with u = 1e9
//          and the last 1000 lines are questions (values near 2e14), 2 updates on [n, n] and [1, 1] only
// Edge cases:
//   1. n = 1, one question, no update
//   2. n = 1, x = 1e9 plus two updates of 1e9: the value 3e9 overflows int
//   3. an update on the whole array [1, n], then questions at both ends
//   4. an update on [n, n] only (the "b + 1" index is n + 1), then every position
//   5. an update on [1, 1], then a question at position 2 (unchanged)
//   6. seven updates of 1e9 on [1, 3] over values 1e9, then every position (8e9)
//   7. only questions, no updates
//   8. adjacent updates [1, 2] and [3, 4], then every position
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// A line is {2, k} for a question or {1, a, b, u} for an update.
void print(const vector<long long> &x, const vector<vector<long long>> &lines) {
    cout << x.size() << ' ' << lines.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
    for (auto &l : lines) {
        for (size_t i = 0; i < l.size(); ++i) cout << l[i] << (i + 1 < l.size() ? ' ' : '\n');
    }
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({5}, {{2, 1}}); return true;
        case 2: print({B}, {{1, 1, 1, B}, {1, 1, 1, B}, {2, 1}}); return true;
        case 3: print({1, 2, 3, 4, 5}, {{1, 1, 5, 10}, {2, 1}, {2, 5}}); return true;
        case 4: print({1, 2, 3, 4}, {{1, 4, 4, 7}, {2, 1}, {2, 2}, {2, 3}, {2, 4}}); return true;
        case 5: print({1, 2, 3}, {{1, 1, 1, 9}, {2, 2}, {2, 1}}); return true;
        case 6: {
            vector<vector<long long>> lines(7, {1, 1, 3, B});
            for (int k = 1; k <= 3; ++k) lines.push_back({2, k});
            print({B, B, B}, lines);
            return true;
        }
        case 7: print({4, 8, 15, 16}, {{2, 4}, {2, 3}, {2, 2}, {2, 1}}); return true;
        case 8: print({1, 1, 1, 1}, {{1, 1, 2, 5}, {1, 3, 4, 7}, {2, 1}, {2, 2}, {2, 3}, {2, 4}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> x;
    vector<vector<long long>> lines;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) x.push_back(rnd(1, B));
        for (int i = 0; i < N; ++i) {
            if (shape == 1) {
                if (i < N - 1000) lines.push_back({1, 1, N, B});
                else lines.push_back({2, rnd(1, N)});
            } else if (rnd(0, 1) == 0) {
                lines.push_back({2, rnd(1, N)});
            } else if (shape == 2) {
                long long p = rnd(0, 1) ? N : 1;
                lines.push_back({1, p, p, rnd(1, B)});
            } else {
                long long a = rnd(1, N), b = rnd(1, N);
                if (a > b) swap(a, b);
                lines.push_back({1, a, b, rnd(1, B)});
            }
        }
    } else {
        int n = rnd(1, 8), q = rnd(1, 10);
        long long top = rnd(0, 2) == 0 ? 1000000000 : 9;
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, top));
        for (int i = 0; i < q; ++i) {
            if (rnd(0, 1) == 0) {
                long long a = rnd(1, n), b = rnd(a, n);
                lines.push_back({1, a, b, rnd(1, top)});
            } else {
                lines.push_back({2, rnd(1, n)});
            }
        }
    }
    print(x, lines);
    return 0;
}
