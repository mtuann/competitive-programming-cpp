// Test generator for CEOI 2016 Kangaroo (2 <= N <= 2000, 1 <= cs, cf <= N, cs != cf).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N cs cf".
//   small  N <= 9 (the brute force tries every permutation)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2000; shape by seed % 3: 0 random cs, cf; 1 cs = 1, cf = N (both ends); 2 cs, cf adjacent in the middle
// Edge cases:
//   1. N = 2 (one jump: the answer is 1)
//   2. N = 3 with cs, cf at the two ends (answer 0: the middle cell would be neither a peak nor a valley)
//   3. N = 3, cs = 1, cf = 2 (answer 1: 1 3 2)
//   4. the sample: 4 2 3
//   5. cs > cf (the route runs right to left overall)
//   6. cs, cf adjacent cells in the middle, N = 9
//   7. cs = N, cf = 1, N = 9
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        const int c[8][3] = {{0, 0, 0}, {2, 1, 2}, {3, 1, 3}, {3, 1, 2}, {4, 2, 3}, {7, 6, 2}, {9, 5, 4}, {9, 9, 1}};
        if (seed < 1 || seed > 7) return 3;
        cout << c[seed][0] << ' ' << c[seed][1] << ' ' << c[seed][2] << '\n';
        return 0;
    }
    if (mode == "max") {
        const int n = 2000;
        int cs, cf;
        if (seed % 3 == 0) {
            cs = (int)rnd(1, n);
            do cf = (int)rnd(1, n); while (cf == cs);
        } else if (seed % 3 == 1) {
            cs = 1, cf = n;
        } else {
            cs = n / 2, cf = n / 2 + 1;
        }
        cout << n << ' ' << cs << ' ' << cf << '\n';
        return 0;
    }
    int n = (int)rnd(2, 9);
    int cs = (int)rnd(1, n), cf;
    do cf = (int)rnd(1, n); while (cf == cs);
    cout << n << ' ' << cs << ' ' << cf << '\n';
    return 0;
}
