// Checker for AOJ CGL_5_A Closest Pair: accept when |answer - expected| < 1e-6 (the judge's error bound).
// Usage: ./check <in> <sol-out> <brute-out>; <brute-out> is empty on max tests: then only check that the
// answer is one finite number in [0, 300] (the diameter of [-100, 100]^2 is below 283).
#include <cmath>
#include <fstream>
#include <iostream>
using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream sol(argv[2]), exp(argv[3]);
    long double got, want, extra;
    if (!(sol >> got) || !isfinite(got) || got < 0 || got > 300) {
        cerr << "bad or missing answer\n";
        return 1;
    }
    if (sol >> extra) {
        cerr << "extra output\n";
        return 1;
    }
    if (!(exp >> want)) return 0;  // max test: no reference
    if (fabsl(got - want) >= 1e-6L) {
        cerr << "expected " << (double)want << ", got " << (double)got << '\n';
        return 1;
    }
    return 0;
}
