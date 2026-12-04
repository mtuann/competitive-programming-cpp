// Test generator for CSES 1662 Subarray Divisibility (1 <= n <= 2e5, -1e9 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then a_1 .. a_n.
//   small  n <= 8 (readable); modes by seed % 3: values in [-6, 6], values in [-1e9, 1e9], multiples of n
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random in [-1e9, 1e9], 1 all zeros (answer 20000100000, above int),
//          2 all equal to -1e9 (|P| up to 2e14). The checker knows the answer of both all-equal shapes.
// Edge cases:
//   1. official sample 3 1 2 7 4 (answer 1)
//   2. n = 1 (every number is divisible by 1: answer 1)
//   3. n = 1, a = -1000000000 (answer 1)
//   4. negative values: 2 -1 -3 (P = 0 2 1 -2, remainders 0 2 1 1 after the shift; answer 1;
//      the raw C++ remainder -2 splits the class and gives 0)
//   5. all zeros, n = 6 (answer 21 = 6 * 7 / 2)
//   6. all equal to n: 4 4 4 4 (answer 10)
//   7. all ones, n = 7: only the whole array works (answer 1; never 0, by pigeonhole on n + 1 prefixes)
//   8. n = 3000, all zeros (answer 4501500; the max shape 1 has the int-overflowing answer)
//   9. n = 2000, all -1e9: prefix sums down to -2e12 (int prefix sums overflow)
//  10. alternating 1e9 and -1e9, n = 8
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const long long E9 = 1000000000;
    vector<long long> a;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {3, 1, 2, 7, 4}; break;
            case 2: a = {5}; break;
            case 3: a = {-E9}; break;
            case 4: a = {2, -1, -3}; break;
            case 5: a.assign(6, 0); break;
            case 6: a.assign(4, 4); break;
            case 7: a.assign(7, 1); break;
            case 8: a.assign(3000, 0); break;
            case 9: a.assign(2000, -E9); break;
            case 10: for (int i = 0; i < 8; ++i) a.push_back(i % 2 ? -E9 : E9); break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = (int)(seed % 3);
        for (int i = 0; i < 200000; ++i) a.push_back(shape == 0 ? rnd(-E9, E9) : shape == 1 ? 0 : -E9);
    } else {
        int n = (int)rnd(1, 8);
        int shape = (int)(seed % 3);
        for (int i = 0; i < n; ++i) a.push_back(shape == 0 ? rnd(-6, 6) : shape == 1 ? rnd(-E9, E9) : n * rnd(-3, 3));
    }
    print(a);
    return 0;
}
