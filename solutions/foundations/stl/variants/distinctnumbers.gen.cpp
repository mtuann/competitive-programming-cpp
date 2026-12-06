// Test generator for CSES 1621 Distinct Numbers (n <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1 .. x_n.
//   small  n <= 10; the value range is 1, 3, 10 or 1e9 (few values force duplicates; 1e9 breaks a
//          fixed-size frequency array)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 all different, 1 all equal, 2 only 100 different values
// Edge cases:
//   1. n = 1 (answer 1)
//   2. all values equal (answer 1)
//   3. all different, sorted (answer 5)
//   4. all different, reverse sorted (answer 5)
//   5. only 1 and 1e9, alternating (answer 2)
//   6. values 1e9, 1e9 - 1, ... near the top of the range, each twice (answer 4)
//   7. n = 2000, all different (answer 2000)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x) {
    cout << x.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    vector<long long> x;
    switch (c) {
        case 1: x = {B}; break;
        case 2: x = {7, 7, 7, 7, 7}; break;
        case 3: x = {1, 2, 3, 4, 5}; break;
        case 4: x = {5, 4, 3, 2, 1}; break;
        case 5: x = {1, B, 1, B, 1, B}; break;
        case 6: x = {B, B - 1, B - 2, B - 3, B - 3, B - 2, B - 1, B}; break;
        case 7: for (int i = 0; i < 2000; ++i) x.push_back((i * 7919LL) % 2000 + 1); break;
        default: return false;
    }
    print(x);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> x;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) x.push_back(i + 1);
        for (int i = N - 1; i > 0; --i) swap(x[i], x[rnd(0, i)]);  // shuffled 1..N: all different
        if (shape == 1) x.assign(N, 1000000000);
        if (shape == 2)
            for (auto &v : x) v = rnd(1, 100) * 10000000;
    } else {
        int n = rnd(1, 10);
        const long long his[] = {1, 3, 10, 1000000000};
        long long hi = his[rnd(0, 3)];
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, hi));
    }
    print(x);
    return 0;
}
