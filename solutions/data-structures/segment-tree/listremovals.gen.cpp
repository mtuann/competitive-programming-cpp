// Test generator for CSES 1749 List Removals (1 <= n <= 2e5, 1 <= x_i <= 1e9, 1 <= p_i <= n - i + 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, x_1 .. x_n, then p_1 .. p_n.
//   small  n <= 12 (readable); values in 1..5 (many equal values) or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random positions, 1 always the last element (p_i = n - i + 1),
//          2 always the first element (p_i = 1)
// Edge cases:
//   1. n = 1
//   2. the sample of the statement (5 / 2 6 1 4 2 / 3 1 3 1 1)
//   3. always remove the last element (the descent goes right at every level)
//   4. always remove the first element (the descent goes left at every level)
//   5. always remove the middle element, n = 9 (not a power of two)
//   6. all values equal, values 1e9 (the output is the values, not the positions)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x, const vector<int> &p) {
    cout << x.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
}

vector<long long> iota1(int n) {
    vector<long long> x(n);
    for (int i = 0; i < n; ++i) x[i] = i + 1;
    return x;
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({7}, {1}); return true;
        case 2: print({2, 6, 1, 4, 2}, {3, 1, 3, 1, 1}); return true;
        case 3: { vector<int> p; for (int i = 8; i >= 1; --i) p.push_back(i); print(iota1(8), p); return true; }
        case 4: print(iota1(8), vector<int>(8, 1)); return true;
        case 5: { vector<int> p; for (int k = 9; k >= 1; --k) p.push_back((k + 1) / 2); print(iota1(9), p); return true; }
        case 6: print(vector<long long>(6, B), {4, 2, 3, 1, 2, 1}); return true;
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
    vector<int> p;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) x.push_back(rnd(1, 1000000000));
        for (int i = 1; i <= N; ++i) {
            int k = N - i + 1;  // current size
            p.push_back(shape == 1 ? k : shape == 2 ? 1 : (int)rnd(1, k));
        }
    } else {
        int n = rnd(1, 12);
        long long hi = rnd(0, 1) ? 5 : 1000000000;
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, hi));
        for (int i = 1; i <= n; ++i) p.push_back((int)rnd(1, n - i + 1));
    }
    print(x, p);
    return 0;
}
