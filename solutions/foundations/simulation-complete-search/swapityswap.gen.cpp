// Test generator for Swapity Swap (USACO 1013): 1 <= n <= 100, 1 <= K <= 1e9, 1 <= A1 < A2 <= n, 1 <= B1 < B2 <= n.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n K", "A1 A2", "B1 B2".
//   small  2 <= n <= 8, K <= 60
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100, K = 1e9 - small; shape by seed % 3: 0 random ranges, 1 A = (1, 94), B = (2, 98)
//          (the longest period for n <= 100, 29 640 rounds), 2 A = B (period 1)
// Edge cases (K stays small enough for the brute force, which performs every round):
//   1. the USACO sample (n = 7, K = 2)
//   2. n = 2, A = B = (1, 2): the two reversals cancel, period 1
//   3. A and B disjoint, (1, 2) and (3, 4): period 2, K odd
//   4. the longest period: A = (1, 94), B = (2, 98), K = 29 640 exactly (back to 1 2 ... 100)
//   5. the same ranges, K = 29 639 (one round short of the period)
//   6. the same ranges, K = 29 641 (one round past the period)
//   7. nested ranges A = (1, 100), B = (40, 60), K = 999 999
//   8. K = 1 with overlapping ranges: no full period is ever reached by the answer
//   9. A = B = (3, 9), n = 10, K = 1 000 000: every round is the identity
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, long long k, int a1, int a2, int b1, int b2) {
    cout << n << ' ' << k << '\n' << a1 << ' ' << a2 << '\n' << b1 << ' ' << b2 << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(7, 2, 2, 5, 3, 7); break;
        case 2: print(2, 5, 1, 2, 1, 2); break;
        case 3: print(4, 7, 1, 2, 3, 4); break;
        case 4: print(100, 29640, 1, 94, 2, 98); break;
        case 5: print(100, 29639, 1, 94, 2, 98); break;
        case 6: print(100, 29641, 1, 94, 2, 98); break;
        case 7: print(100, 999999, 1, 100, 40, 60); break;
        case 8: print(9, 1, 2, 8, 1, 5); break;
        case 9: print(10, 1000000, 3, 9, 3, 9); break;
        default: return false;
    }
    return true;
}

void range(int n, int &l, int &r) {
    l = (int)rnd(1, n - 1);
    r = (int)rnd(l + 1, n);
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, a1, a2, b1, b2;
    long long k;
    if (mode == "max") {
        n = 100;
        k = 1000000000 - rnd(0, 1000);
        int shape = (int)(seed % 3);
        if (shape == 1) a1 = 1, a2 = 94, b1 = 2, b2 = 98;
        else {
            range(n, a1, a2);
            if (shape == 2) b1 = a1, b2 = a2;
            else range(n, b1, b2);
        }
    } else {
        n = (int)rnd(2, 8);
        k = rnd(1, 60);
        range(n, a1, a2);
        range(n, b1, b2);
    }
    print(n, k, a1, a2, b1, b2);
    return 0;
}
