// Test generator for the Deutsch-Jozsa Oracle Benchmark: 1 <= n <= 20, f constant or balanced.
// Prints n, then f(0..2^n - 1). Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 6, constant (1 in 4) or a random balanced f
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 20 (1048576 values); by seed: random balanced, constant 1, balanced 0...0 1...1
// Edge cases:
//   1. n = 1, f = 0 0 (constant 0)
//   2. n = 1, f = 1 1 (constant 1)
//   3. n = 1, f = 0 1 (balanced)
//   4. n = 1, f = 1 0 (balanced)
//   5. n = 3, f = 0 0 0 0 1 1 1 1 (balanced; the first half alone looks constant)
//   6. n = 3, f = 0 1 1 0 1 0 0 1 (balanced; f(0) = f(7), the ends alone look constant)
//   7. n = 3, f = 1 0 1 0 1 0 1 0 (balanced on the lowest bit)
//   8. n = 3, all 1 (constant 1, sum -8)
//   9. n = 12, all 0
//  10. n = 12, balanced: f(x) = parity of x & 0x800 (one bit of the top qubit)
//  11. n = 12, balanced, only the last two values break the pattern 0 1 0 1 ... (random elsewhere is balanced)
//  12. n = 12, random balanced
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

vector<int> balanced(int n) {
    vector<int> f(size_t(1) << n, 0);
    fill(f.begin(), f.begin() + f.size() / 2, 1);
    shuffle(f.begin(), f.end(), rng);
    return f;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    int n = 1;
    vector<int> f;
    if (mode == "edge") {
        switch (seed) {
            case 1: f = {0, 0}; break;
            case 2: f = {1, 1}; break;
            case 3: f = {0, 1}; break;
            case 4: f = {1, 0}; break;
            case 5: n = 3, f = {0, 0, 0, 0, 1, 1, 1, 1}; break;
            case 6: n = 3, f = {0, 1, 1, 0, 1, 0, 0, 1}; break;
            case 7: n = 3, f = {1, 0, 1, 0, 1, 0, 1, 0}; break;
            case 8: n = 3, f.assign(8, 1); break;
            case 9: n = 12, f.assign(4096, 0); break;
            case 10:
                n = 12;
                for (int x = 0; x < 4096; ++x) f.push_back((x & 0x800) ? 1 : 0);
                break;
            case 11:
                n = 12;
                for (int x = 0; x < 4096; ++x) f.push_back(x % 2);
                f[4094] = 1, f[4095] = 0;
                break;
            case 12: n = 12, f = balanced(12); break;
            default: return 3;
        }
    } else if (mode == "max") {
        n = 20;
        if (seed % 3 == 1) f = balanced(n);
        else if (seed % 3 == 2) f.assign(size_t(1) << n, 1);
        else
            for (size_t x = 0; x < (size_t(1) << n); ++x) f.push_back(x >= (size_t(1) << (n - 1)));
    } else {
        n = (int)rnd(1, 6);
        if (rnd(0, 3) == 0) f.assign(size_t(1) << n, (int)rnd(0, 1));
        else f = balanced(n);
    }
    printf("%d\n", n);
    for (size_t i = 0; i < f.size(); ++i) printf("%d%c", f[i], i + 1 < f.size() ? ' ' : '\n');
    return 0;
}
