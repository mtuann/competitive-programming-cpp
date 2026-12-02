// Test generator for CSES 1634 Minimizing Coins (n <= 100, x <= 10^6, 1 <= c_i <= 10^6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x" and the n coin values.
//   small  n <= 4, x <= 40, values <= 12 (the brute force tries every count of every value)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100, x = 10^6; shape by seed % 3: 0 random values, 1 the values 1..100 (most work per
//          total), 2 even values only with an odd x (answer -1 after the full table)
// Edge cases:
//   1. x = 1, one coin 1 (answer 1)
//   2. one coin larger than x (answer -1)
//   3. only even coins, odd x (answer -1)
//   4. greedy trap: coins 1 3 4, x = 6 (greedy 3 coins, answer 2)
//   5. the CSES sample: coins 1 5 7, x = 11 (answer 3)
//   6. repeated coin values 3 3 3, x = 9 (answer 3)
//   7. one coin 1, x = 40 (answer 40: the longest chain)
//   8. coins that only combine: 6 10 15, x = 31 (answer 3: 6 + 10 + 15), x = 1..5 unreachable
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &c, int x) {
    cout << c.size() << ' ' << x << '\n';
    for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 < c.size() ? ' ' : '\n');
}

bool edge(int k) {
    switch (k) {
        case 1: print({1}, 1); return true;
        case 2: print({5}, 3); return true;
        case 3: print({2, 4, 6}, 9); return true;
        case 4: print({1, 3, 4}, 6); return true;
        case 5: print({1, 5, 7}, 11); return true;
        case 6: print({3, 3, 3}, 9); return true;
        case 7: print({1}, 40); return true;
        case 8: print({6, 10, 15}, 31); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> c;
    int x;
    if (mode == "max") {
        int shape = seed % 3;
        x = 1000000;
        for (int i = 0; i < 100; ++i) c.push_back(shape == 0 ? (int)rnd(1, 1000000) : shape == 1 ? i + 1 : 2 * (int)rnd(1, 50000));
        if (shape == 2) x = 999999;
    } else {
        int n = rnd(1, 4);
        x = rnd(1, 40);
        for (int i = 0; i < n; ++i) c.push_back(rnd(1, 12));
    }
    print(c, x);
    return 0;
}
