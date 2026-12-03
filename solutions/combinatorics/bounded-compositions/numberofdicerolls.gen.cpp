// Test generator for LeetCode 1155 (input "n k target"; 1 <= n, k <= 30, 1 <= target <= 1000).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 5, k <= 6, target in 1..n*k+2 (enumerable)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = k = 30; target by seed % 4: 0 random, 1 = 465 (the middle, largest count), 2 = 1000, 3 = 500
// Edge cases:
//   1. sample 1: 1 6 3 (answer 1)
//   2. sample 2: 2 6 7 (answer 6)
//   3. sample 3: 30 30 500 (answer 222616187)
//   4. 1 1 1 (one die with one face)
//   5. 1 1 2 (target above n * k: 0)
//   6. 30 1 30 (every die shows 1: 1)
//   7. 2 30 1 (target below n: 0)
//   8. 30 30 900 (every die at its cap: 1)
//   9. 30 30 899 (one die one below its cap: 30)
//  10. 3 4 7 (the page's worked example: 12)
//  11. 30 30 1000 (above n * k = 900: 0)
//  12. 30 2 45 (two faces: C(30, 15))
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") {
        static const int cases[][3] = {{1, 6, 3},   {2, 6, 7},    {30, 30, 500}, {1, 1, 1},     {1, 1, 2},  {30, 1, 30},
                                       {2, 30, 1},  {30, 30, 900}, {30, 30, 899}, {3, 4, 7},    {30, 30, 1000}, {30, 2, 45}};
        int count = (int)(sizeof(cases) / sizeof(cases[0]));
        if (seed < 1 || seed > count) return 3;
        const int* c = cases[seed - 1];
        cout << c[0] << ' ' << c[1] << ' ' << c[2] << '\n';
        return 0;
    }
    if (mode == "max") {
        long long targets[] = {rnd(1, 1000), 465, 1000, 500};
        cout << 30 << ' ' << 30 << ' ' << targets[seed % 4] << '\n';
        return 0;
    }
    long long n = rnd(1, 5), k = rnd(1, 6);
    cout << n << ' ' << k << ' ' << rnd(1, n * k + 2) << '\n';
    return 0;
}
