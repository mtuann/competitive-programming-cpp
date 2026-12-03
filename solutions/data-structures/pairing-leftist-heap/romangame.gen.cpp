// Test generator for Luogu P2713 Roman Game (n <= 1e6, m <= 1e5, distinct scores 0..1e7).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, m <= 12, distinct scores from 0..20
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6, m = 1e5; shape by seed % 3: 0 random commands; 1 increasing scores joined as a chain
//          (each join puts the larger root under the smaller one), then kills; 2 one huge group from M 1 i,
//          then K on random (often dead) soldiers
// Edge cases:
//   1. n = 1: K 1 twice (the score, then 0)
//   2. M i i and M on two soldiers already in one group (ignored)
//   3. score 0 killed, then K on the dead soldier also prints 0
//   4. M with a dead soldier is ignored
//   5. a group killed empty, its soldiers used again
//   6. the statement sample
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
struct Op { char t; int i, j; };
void print(const vector<int>& a, const vector<Op>& ops) {
    string s = to_string(a.size()) + "\n";
    for (size_t k = 0; k < a.size(); ++k) s += to_string(a[k]) + (k + 1 < a.size() ? " " : "\n");
    s += to_string(ops.size()) + "\n";
    for (auto& o : ops) s += o.t == 'M' ? "M " + to_string(o.i) + " " + to_string(o.j) + "\n" : "K " + to_string(o.i) + "\n";
    fwrite(s.data(), 1, s.size(), stdout);
}
vector<int> distinct(int n, int hi) {  // n distinct values from 0..hi in random order
    vector<int> v;
    if (hi < 4 * n) {
        v.resize(hi + 1);
        iota(v.begin(), v.end(), 0);
        shuffle(v.begin(), v.end(), rng);
        v.resize(n);
    } else {
        vector<int> all(n);
        for (int k = 0; k < n; ++k) all[k] = (int)((long long)k * (hi / n) + rnd(0, hi / n - 1));
        shuffle(all.begin(), all.end(), rng);
        v = all;
    }
    return v;
}

bool edge(int c) {
    switch (c) {
        case 1: print({7}, {{'K', 1, 0}, {'K', 1, 0}}); return true;
        case 2: print({4, 2, 6}, {{'M', 1, 1}, {'M', 1, 2}, {'M', 2, 1}, {'K', 3, 0}, {'K', 1, 0}, {'K', 1, 0}}); return true;
        case 3: print({0, 5}, {{'M', 1, 2}, {'K', 2, 0}, {'K', 1, 0}, {'K', 2, 0}}); return true;
        case 4: print({3, 1, 2}, {{'K', 2, 0}, {'M', 2, 3}, {'M', 3, 2}, {'K', 3, 0}, {'K', 1, 0}}); return true;
        case 5: print({8, 3, 6, 1}, {{'M', 1, 2}, {'K', 1, 0}, {'K', 1, 0}, {'M', 1, 3}, {'M', 4, 3}, {'K', 3, 0}, {'K', 3, 0}, {'K', 4, 0}}); return true;
        case 6: print({100, 90, 66, 99, 10}, {{'M', 1, 5}, {'K', 1, 0}, {'K', 1, 0}, {'M', 2, 3}, {'M', 3, 4}, {'K', 5, 0}, {'K', 4, 0}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> a;
    vector<Op> ops;
    if (mode == "max") {
        const int N = 1000000, M = 100000;
        int shape = seed % 3;
        if (shape == 1) {
            a.resize(N);
            for (int k = 0; k < N; ++k) a[k] = k * 10;
        } else a = distinct(N, 10000000);
        if (shape == 0) {
            for (int k = 0; k < M; ++k) {
                if (rng() % 3) ops.push_back({'M', (int)rnd(1, N), (int)rnd(1, N)});
                else ops.push_back({'K', (int)rnd(1, N), 0});
            }
        } else if (shape == 1) {
            for (int k = 1; k < M * 3 / 4; ++k) ops.push_back({'M', k + 1, k});
            while ((int)ops.size() < M) ops.push_back({'K', (int)rnd(1, M), 0});
        } else {
            for (int k = 2; (int)ops.size() < M / 2; ++k) ops.push_back({'M', 1, k});
            while ((int)ops.size() < M) ops.push_back({'K', (int)rnd(1, M / 2), 0});
        }
    } else {
        int n = rnd(1, 8), m = rnd(1, 12);
        a = distinct(n, 20);
        for (int k = 0; k < m; ++k) {
            if (rng() % 2) ops.push_back({'M', (int)rnd(1, n), (int)rnd(1, n)});
            else ops.push_back({'K', (int)rnd(1, n), 0});
        }
    }
    print(a, ops);
    return 0;
}
