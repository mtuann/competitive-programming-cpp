// Test generator for Kattis Catalan Numbers: q, then q lines x (1 <= q <= 1000, 1 <= x <= 5000); print C_x.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  q <= 8 queries with x <= 60 (the brute force is O(x^2) big products)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    q = 1000 at the real limits, by seed % 3: all x = 5000; random x in [1, 5000]; x = 4001..5000
//          (no brute force on max inputs: the solution must only be fast and not crash)
// Edge cases (x <= 150 so the brute force stays fast):
//   1. the statement sample (1 2 3 4 5 50)
//   2. x = 1 only (the smallest query, C_1 = 1)
//   3. x = 1..20: C_20 = 6564120420 is the first value above 2^31; an int multiplier overflows from x = 19 (C_18 * 74)
//   4. x = 35..40: C_35 = 3.1 * 10^18 is the last value below 2^63, C_36 = 1.2 * 10^19 overflows long long
//      (it still fits unsigned long long), C_37 overflows every 64-bit type
//   5. x where C_x grows from 9 to 10, 18 to 19 and 27 to 28 digits (a new limb): 18, 19, 34, 35, 49, 50
//   6. repeated and unsorted queries: 150, 3, 150, 1, 99, 3
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(const vector<int>& xs) {
    printf("%zu\n", xs.size());
    for (int x : xs) printf("%d\n", x);
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<int> xs;
    if (mode == "edge") {
        switch (seed) {
            case 1: xs = {1, 2, 3, 4, 5, 50}; break;
            case 2: xs = {1}; break;
            case 3: for (int x = 1; x <= 20; ++x) xs.push_back(x); break;
            case 4: xs = {35, 36, 37, 38, 39, 40}; break;
            case 5: xs = {18, 19, 34, 35, 49, 50}; break;
            case 6: xs = {150, 3, 150, 1, 99, 3}; break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = (int)(seed % 3);
        for (int i = 0; i < 1000; ++i) xs.push_back(shape == 0 ? 5000 : shape == 1 ? rnd(1, 5000) : 4001 + i);
    } else {
        int q = rnd(1, 8);
        for (int i = 0; i < q; ++i) xs.push_back(rnd(1, 60));
    }
    print(xs);
    return 0;
}
