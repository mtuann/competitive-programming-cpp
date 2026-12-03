// Test generator for CSES 2181 Counting Tilings (1 <= n <= 10, 1 <= m <= 1000).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m".
//   small  n = 1..5, m = 1..8 (n * m <= 40, the brute force stays fast)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 5: 0 n = 10, m = 1000 (the limit); 1 n = 9, m = 1000;
//          2 n = 10, m = 999; 3 n = 9, m = 999 (odd area, answer 0); 4 random n = 8..10, m = 900..1000
// Edge cases:
//   1. 1 1  (one cell, answer 0)           2. 1 2  (one domino, 1)
//   3. 1 7  (one row, odd length, 0)       4. 1 8  (one row, even length, 1)
//   5. 2 1  (n > m: one vertical domino)   6. 2 10 (Fibonacci: 89)
//   7. 3 3  (odd area, 0)                  8. 3 4  (the worked example, 11)
//   9. 4 7  (the sample, 781)             10. 5 4  (n > m, 95)
//  11. 6 6  (6728)                         12. 8 1 (n > m, one column, 1)
//  13. 5 8  (14824: the largest edge case for the brute force)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

bool edge(int k) {
    static const int cases[][2] = {{1, 1}, {1, 2}, {1, 7}, {1, 8}, {2, 1}, {2, 10}, {3, 3},
                                   {3, 4}, {4, 7}, {5, 4}, {6, 6}, {8, 1}, {5, 8}};
    if (k < 1 || k > (int)(sizeof(cases) / sizeof(cases[0]))) return false;
    cout << cases[k - 1][0] << ' ' << cases[k - 1][1] << '\n';
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int shape = (int)(seed % 5);
        int n = 10, m = 1000;
        if (shape == 1) n = 9;
        else if (shape == 2) m = 999;
        else if (shape == 3) n = 9, m = 999;
        else if (shape == 4) n = (int)rnd(8, 10), m = (int)rnd(900, 1000);
        cout << n << ' ' << m << '\n';
        return 0;
    }
    int n = (int)rnd(1, 5);
    int m = (int)rnd(1, 8);
    cout << n << ' ' << m << '\n';
    return 0;
}
