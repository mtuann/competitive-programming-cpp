// Test generator for UVa 10104 Euclid Problem (lines "A B" until end of input, 0 <= A, B <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints several lines "A B".
//   small  1..6 lines, A, B <= 60 (readable; the brute force searches |X| <= max(A, B) + 1)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    1e5 lines; shape by seed % 3: 0 random values up to 1e9, 1 consecutive Fibonacci numbers
//          (the longest Euclid runs), 2 a multiple of the other value and equal values
// Edge cases:
//   1. the UVa sample: 4 6 and 17 17
//   2. one value is 0: 0 7 and 7 0
//   3. one value is 1: 1 50 and 50 1
//   4. B divides A, and A divides B: 48 12, 12 48
//   5. coprime consecutive Fibonacci numbers 55 34, 34 55 (longest run for their size)
//   6. A < B and A > B with gcd > 1: 18 30, 30 18
//   7. coprime neighbours 999 1000 and 1000 999 (values near 1e9 are in max mode only)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<long long, long long>> &v) {
    for (auto [a, b] : v) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({{4, 6}, {17, 17}}); return true;
        case 2: print({{0, 7}, {7, 0}}); return true;
        case 3: print({{1, 50}, {50, 1}}); return true;
        case 4: print({{48, 12}, {12, 48}}); return true;
        case 5: print({{55, 34}, {34, 55}}); return true;
        case 6: print({{18, 30}, {30, 18}}); return true;
        case 7: print({{999, 1000}, {1000, 999}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<long long, long long>> v;
    if (mode == "max") {
        int shape = seed % 3;
        vector<long long> fib = {1, 2};
        while (fib.back() <= 1000000000) fib.push_back(fib[fib.size() - 1] + fib[fib.size() - 2]);
        fib.pop_back();
        for (int i = 0; i < 100000; ++i) {
            if (shape == 1) {
                int k = rnd(1, fib.size() - 1);
                v.push_back({fib[k], fib[k - 1]});
            } else if (shape == 2) {
                long long b = rnd(1, 1000000), a = b * rnd(1, 1000);
                v.push_back(i % 2 ? make_pair(a, b) : make_pair(a, a));
            } else {
                v.push_back({rnd(0, 1000000000), rnd(0, 1000000000)});
            }
        }
    } else {
        int lines = rnd(1, 6);
        for (int i = 0; i < lines; ++i) {
            long long a = rnd(0, 60), b = rnd(0, 60);
            if (rnd(0, 3) == 0) a = b * rnd(1, 3);
            if (a == 0 && b == 0) b = rnd(1, 60);
            v.push_back({a, b});
        }
    }
    print(v);
    return 0;
}
