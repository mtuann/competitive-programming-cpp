// Test generator for CSES 3112 Hidden Integer (interactive): prints a test for hiddeninteger.interactor.cpp,
// the hidden x (1 <= x <= 10^9) on one line.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  x in 1..1000 (small enough for the brute force, which asks x questions)
//   edge   edge case number <seed>; exit code 3 after the last one:
//          1. x = 7 (the statement's example)  2. x = 1  3. x = 10^9  4. x = 10^9 - 1  5. x = 2
//          6. x = 2^29 = 536870912  7. x = 2^29 + 1  8. x = 500000000  9. x = 500000001
//   max    x random in 1..10^9
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    if (mode == "edge") {
        const long long cases[] = {7, 1, 1000000000, 999999999, 2, 536870912, 536870913, 500000000, 500000001};
        if (seed < 1 || seed > 9) return 3;
        printf("%lld\n", cases[seed - 1]);
        return 0;
    }
    long long hi = mode == "max" ? 1000000000 : 1000;
    printf("%lld\n", 1 + (long long)(rng() % hi));
    return 0;
}
