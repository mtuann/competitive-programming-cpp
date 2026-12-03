// Test generator for Luogu P3377 Mergeable Heap 1 (n, m <= 1e5, keys are positive ints).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", the n keys, then m operations.
//   small  n <= 8, m <= 12; keys from 1..5 (many ties) or 1..2^31 - 1
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 1e5; shape by seed % 4: 0 random operations; 1 descending keys of items 1..n/2 melded
//          as a chain (each new item becomes the root: long DSU paths), then singletons with large keys
//          melded into it (they walk the right spine: quadratic without the leftist swap) and pops;
//          2 all keys equal, one big heap,
//          pops through deleted items; 3 a balanced tournament of melds, then pops and melds mixed
// Edge cases:
//   1. n = 1: pop twice (1 then -1), meld the item with itself
//   2. meld x with x and two items already in one heap (both ignored)
//   3. operations on a deleted item: pop prints -1, a meld with it is ignored
//   4. all keys equal: the first-given item is deleted first (a later pop on it prints -1)
//   5. keys 2147483647 and 1 (int range)
//   6. descending keys melded one by one, then pop everything (pop order 1, 2, ...)
//   7. a heap popped empty, then its items are used again
//   8. the statement sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op { int t, x, y; };
void print(const vector<long long>& a, const vector<Op>& ops) {
    string s = to_string(a.size()) + " " + to_string(ops.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) s += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    for (auto& o : ops) s += o.t == 1 ? "1 " + to_string(o.x) + " " + to_string(o.y) + "\n" : "2 " + to_string(o.x) + "\n";
    cout << s;
}

bool edge(int c) {
    const long long M = 2147483647;
    switch (c) {
        case 1: print({7}, {{2, 1, 0}, {1, 1, 1}, {2, 1, 0}}); return true;
        case 2: print({4, 2, 6}, {{1, 1, 1}, {1, 1, 2}, {1, 2, 1}, {1, 1, 2}, {2, 1, 0}, {2, 1, 0}, {2, 3, 0}}); return true;
        case 3: print({3, 1, 2}, {{2, 2, 0}, {1, 2, 3}, {2, 2, 0}, {1, 1, 3}, {2, 1, 0}, {2, 3, 0}, {2, 3, 0}}); return true;
        case 4: print({5, 5, 5, 5}, {{1, 4, 3}, {1, 4, 2}, {1, 2, 1}, {2, 4, 0}, {2, 1, 0}, {2, 4, 0}, {2, 2, 0}, {2, 4, 0}, {2, 3, 0}}); return true;
        case 5: print({M, 1, M, 1}, {{1, 1, 2}, {1, 3, 4}, {1, 2, 3}, {2, 1, 0}, {2, 1, 0}, {2, 1, 0}, {2, 1, 0}, {2, 3, 0}}); return true;
        case 6: {
            vector<long long> a;
            vector<Op> ops;
            for (int i = 1; i <= 9; ++i) a.push_back(10 - i);
            for (int i = 2; i <= 9; ++i) ops.push_back({1, i, i - 1});
            for (int i = 0; i < 10; ++i) ops.push_back({2, 1, 0});
            print(a, ops);
            return true;
        }
        case 7: print({8, 3, 6, 1}, {{1, 1, 2}, {2, 1, 0}, {2, 1, 0}, {1, 1, 3}, {1, 2, 4}, {1, 4, 3}, {2, 3, 0}, {2, 3, 0}, {2, 4, 0}}); return true;
        case 8: print({1, 5, 4, 2, 3}, {{1, 1, 5}, {1, 2, 5}, {2, 2, 0}, {1, 4, 2}, {2, 2, 0}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    vector<Op> ops;
    if (mode == "max") {
        const int N = 100000, M = 100000;
        int shape = seed % 4;
        for (int i = 1; i <= N; ++i) a.push_back(shape == 1 ? (i <= N / 2 ? N + 1 - i : N + i) : shape == 2 ? 1000 : rnd(1, 2147483647));
        if (shape == 0) {
            for (int k = 0; k < M; ++k) {
                if (rng() % 3) ops.push_back({1, (int)rnd(1, N), (int)rnd(1, N)});
                else ops.push_back({2, (int)rnd(1, N), 0});
            }
        } else if (shape == 1) {
            for (int i = 2; i <= N / 2; ++i) ops.push_back({1, i, i - 1});
            for (int j = N / 2 + 1; (int)ops.size() < M; ++j) {
                ops.push_back({1, 1, j});
                if (j % 8 == 0) ops.push_back({2, 1, 0});
            }
            ops.resize(M);
        } else if (shape == 2) {
            for (int i = 2; i <= N && (int)ops.size() < M / 2; ++i) ops.push_back({1, 1, i});
            while ((int)ops.size() < M) ops.push_back({2, (int)rnd(1, N), 0});
        } else {
            for (int step = 1; step < N && (int)ops.size() < M * 3 / 4; step *= 2)
                for (int i = 1; i + step <= N && (int)ops.size() < M * 3 / 4; i += 2 * step) ops.push_back({1, i, i + step});
            while ((int)ops.size() < M) {
                if (rng() % 2) ops.push_back({2, (int)rnd(1, N), 0});
                else ops.push_back({1, (int)rnd(1, N), (int)rnd(1, N)});
            }
        }
    } else {
        int n = rnd(1, 8), m = rnd(1, 12);
        long long hi = rng() % 2 ? 5 : 2147483647;
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, hi));
        for (int k = 0; k < m; ++k) {
            if (rng() % 2) ops.push_back({1, (int)rnd(1, n), (int)rnd(1, n)});
            else ops.push_back({2, (int)rnd(1, n), 0});
        }
    }
    print(a, ops);
    return 0;
}
