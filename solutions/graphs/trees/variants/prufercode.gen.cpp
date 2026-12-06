// Test generator for CSES 1134 Prüfer Code (3 <= n <= 2 * 10^5; n - 2 values in 1..n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then the code.
//   small  3 <= n <= 10, every value uniform in 1..n (every code is valid: Cayley's bijection)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 200 000; shape by seed % 5: 0 uniform random, 1 all values n (a star around n),
//          2 the path 2 3 ... n-1 (path 1-2-...-n), 3 the decreasing code n-1 ... 2 (every new leaf is smaller
//          than the pointer: the longest chain of "take x at once"), 4 values from a few hubs 1..5
// Edge cases:
//   1. n = 3, code 1 (star around 1)
//   2. n = 3, code 3 (the largest label in the code)
//   3. the CSES sample: 5 / 2 2 4
//   4. the topic page's worked example: 8 / 5 3 3 1 5 4
//   5. a star around 1: 7 / 1 1 1 1 1
//   6. a path: 7 / 2 3 4 5 6
//   7. decreasing: 7 / 6 5 4 3 2 (path 1-6-5-4-3-2-7)
//   8. all values n: 6 / 6 6 6 6
//   9. a leaf becomes the new smallest leaf twice in a row: 8 / 4 3 2 8 8 8
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<int>& code) {
    cout << n << '\n';
    for (size_t i = 0; i < code.size(); ++i) cout << code[i] << (i + 1 < code.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print(3, {1}); return true;
        case 2: print(3, {3}); return true;
        case 3: print(5, {2, 2, 4}); return true;
        case 4: print(8, {5, 3, 3, 1, 5, 4}); return true;
        case 5: print(7, {1, 1, 1, 1, 1}); return true;
        case 6: print(7, {2, 3, 4, 5, 6}); return true;
        case 7: print(7, {6, 5, 4, 3, 2}); return true;
        case 8: print(6, {6, 6, 6, 6}); return true;
        case 9: print(8, {4, 3, 2, 8, 8, 8}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n = mode == "max" ? 200000 : (int)rnd(3, 10);
    int shape = mode == "max" ? seed % 5 : 0;
    vector<int> code(n - 2);
    for (int i = 0; i < n - 2; ++i) {
        if (shape == 0) code[i] = (int)rnd(1, n);
        if (shape == 1) code[i] = n;
        if (shape == 2) code[i] = i + 2;
        if (shape == 3) code[i] = n - 1 - i;
        if (shape == 4) code[i] = (int)rnd(1, 5);
    }
    print(n, code);
    return 0;
}
