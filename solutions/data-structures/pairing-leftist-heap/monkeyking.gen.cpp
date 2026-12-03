// Test generator for Luogu P1456 Monkey King (several test cases; N, M <= 1e5; strengths 0..32768).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1-3 test cases, N <= 7, M <= 10, strengths 0..40 (ties, halving down to 0)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    two test cases with N = M = 1e5; shape by seed % 3: 0 random pairs; 1 all strengths 32768
//          and a chain of conflicts (i, i + 1) then repeated fights inside one big group; 2 conflicts
//          always against monkey 1 (one heap absorbs everything; its root is halved every time)
// Edge cases:
//   1. N = 1: the monkey fights itself (-1)
//   2. x = y and two monkeys already friends (-1)
//   3. strengths 1 and 0: halving gives 0, the answer can be 0
//   4. two test cases: the second must not see the groups of the first
//   5. equal strengths in one group: only one of them is halved
//   6. 32768 halved again and again (32768, 16384, ...)
//   7. the statement sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
string out;
void tc(const vector<int>& s, const vector<pair<int, int>>& q) {
    out += to_string(s.size()) + "\n";
    for (int v : s) out += to_string(v) + "\n";
    out += to_string(q.size()) + "\n";
    for (auto [x, y] : q) out += to_string(x) + " " + to_string(y) + "\n";
}

bool edge(int c) {
    switch (c) {
        case 1: tc({5}, {{1, 1}}); break;
        case 2: tc({4, 9, 2}, {{2, 2}, {1, 2}, {2, 1}, {3, 3}, {3, 1}, {2, 3}}); break;
        case 3: tc({1, 0, 1}, {{1, 2}, {3, 2}, {1, 3}}); break;
        case 4: tc({8, 6}, {{1, 2}, {2, 1}}); tc({8, 6, 3}, {{1, 2}, {2, 3}}); break;
        case 5: tc({10, 10, 10, 1}, {{1, 2}, {3, 4}, {1, 3}, {2, 4}}); break;
        case 6: {
            vector<int> s(16, 32768);
            vector<pair<int, int>> q;
            for (int i = 2; i <= 16; ++i) q.push_back({1, i});
            tc(s, q);
            break;
        }
        case 7: tc({20, 16, 10, 10, 4}, {{2, 3}, {3, 4}, {3, 5}, {4, 5}, {1, 5}}); break;
        default: return false;
    }
    cout << out;
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000, M = 100000;
        int shape = seed % 3;
        for (int t = 0; t < 2; ++t) {
            vector<int> s(N);
            vector<pair<int, int>> q;
            for (int& v : s) v = shape == 1 ? 32768 : (int)rnd(0, 32768);
            if (shape == 0) {
                for (int k = 0; k < M; ++k) q.push_back({(int)rnd(1, N), (int)rnd(1, N)});
            } else if (shape == 1) {
                for (int i = 1; i < N && (int)q.size() < M / 2; ++i) q.push_back({i, i + 1});
                while ((int)q.size() < M) q.push_back({(int)rnd(1, N), (int)rnd(1, N)});
            } else {
                for (int k = 0; k < M; ++k) q.push_back({1, (int)rnd(1, N)});
            }
            tc(s, q);
        }
    } else {
        int T = rnd(1, 3);
        for (int t = 0; t < T; ++t) {
            int n = rnd(1, 7), m = rnd(1, 10);
            vector<int> s(n);
            for (int& v : s) v = rnd(0, 40);
            vector<pair<int, int>> q;
            for (int k = 0; k < m; ++k) q.push_back({(int)rnd(1, n), (int)rnd(1, n)});
            tc(s, q);
        }
    }
    cout << out;
    return 0;
}
