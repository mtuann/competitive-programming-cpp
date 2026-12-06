// Test generator for CSES 1083 Missing Number (2 <= n <= 2e5; the n - 1 given numbers are distinct).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then the n - 1 numbers.
//   small  n between 2 and 10, shuffled (readable)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//          (the brute force is linear, so edge cases may use n = 2e5)
//   max    n = 2e5, a random missing number, shuffled (n(n+1)/2 = 20000100000 overflows int)
// Edge cases:
//   1. n = 2, the missing number is 1
//   2. n = 2, the missing number is 2
//   3. n = 5, sorted input, the middle number 3 is missing
//   4. n = 5, reverse sorted input, the last number 5 is missing
//   5. n = 2e5, sorted, 1 is missing
//   6. n = 2e5, reverse sorted, 2e5 is missing
//   7. n = 2e5, shuffled, 123457 is missing
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// order: 0 sorted, 1 reverse sorted, 2 shuffled
void print(int n, int missing, int order) {
    vector<int> v;
    for (int i = 1; i <= n; ++i)
        if (i != missing) v.push_back(i);
    if (order == 1) reverse(v.begin(), v.end());
    if (order == 2)
        for (int i = (int)v.size() - 1; i > 0; --i) swap(v[i], v[rnd(0, i)]);
    cout << n << '\n';
    for (size_t i = 0; i < v.size(); ++i) cout << v[i] << (i + 1 < v.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, 1, 0); return true;
        case 2: print(2, 2, 0); return true;
        case 3: print(5, 3, 0); return true;
        case 4: print(5, 5, 1); return true;
        case 5: print(200000, 1, 0); return true;
        case 6: print(200000, 200000, 1); return true;
        case 7: print(200000, 123457, 2); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n = mode == "max" ? 200000 : rnd(2, 10);
    print(n, rnd(1, n), 2);
    return 0;
}
