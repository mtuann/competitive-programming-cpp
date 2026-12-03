// Test generator for CSES 2220 Counting Numbers (0 <= a <= b <= 10^18). Prints "a b".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  a of 1 to 18 digits, b - a < 60 (every 4th seed < 2000): the brute force checks each number
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 the whole range [0, 10^18], 1 random a with b = 10^18, 2 random a <= b
// Edge cases:
//   1. a = b = 0 (the integer 0 counts: 1)
//   2. [0, 9]: every one-digit number (10)
//   3. a = b = 11 (invalid: 0)
//   4. a = b = 10 (valid; a - 1 = 9 has fewer digits: 1)
//   5. [0, 100]: 0..9 must count although "007" has leading zeros (91)
//   6. [99, 101]: crossing a power of ten (1: only 101)
//   7. [1, 1000]: a = 1, b a power of ten
//   8. [10^18 - 500, 10^18]: b has 19 digits and adjacent zeros
//   9. [10^18 - 1000, 10^18 - 1]: b = 999...9, all digits equal
//  10. [123, 321]: the CSES sample (171)
//  11. around 5454545454545454: the tight path stays valid all the way
//  12. [7777777777, 7777778777]: all digits equal on the tight path
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

const long long LIM = 1000000000000000000LL;  // 10^18
const long long EDGE[][2] = {
    {0, 0}, {0, 9}, {11, 11}, {10, 10}, {0, 100}, {99, 101}, {1, 1000},
    {LIM - 500, LIM}, {LIM - 1000, LIM - 1}, {123, 321},
    {5454545454545454LL - 300, 5454545454545454LL + 300}, {7777777777LL, 7777778777LL},
};

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    if (mode == "edge") {
        if (seed < 1 || seed > sizeof(EDGE) / sizeof(EDGE[0])) return 3;
        cout << EDGE[seed - 1][0] << ' ' << EDGE[seed - 1][1] << '\n';
        return 0;
    }
    if (mode == "max") {
        long long a = 0, b = LIM;
        if (seed % 3 == 1) a = (long long)(rng() % LIM);
        if (seed % 3 == 2) {
            a = (long long)(rng() % LIM), b = (long long)(rng() % LIM);
            if (a > b) swap(a, b);
        }
        cout << a << ' ' << b << '\n';
        return 0;
    }
    int len = 1 + rng() % 18;
    long long hi = 1;
    for (int i = 0; i < len; ++i) hi *= 10;
    long long a = (long long)(rng() % hi);
    long long b = a + (long long)(rng() % (seed % 4 == 0 ? 2000 : 60));
    cout << a << ' ' << b << '\n';
    return 0;
}
