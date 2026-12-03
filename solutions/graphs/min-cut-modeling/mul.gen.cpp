// Test generator for MUL (ARC 085 E: 1 <= N <= 100, |a_i| <= 10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then a_1..a_N.
//   small  N in 1..16 (the brute tries 2^N smash sets), a_i in [-9, 9] or near +-10^9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 100; seed % 3: 0 random in [-10^9, 10^9], 1 all +10^9 (answer 10^11, needs long long),
//          2 a_1 = -10^9 and every other a_i = 10^9 / 100 (gem 1 blocks everything: is it worth paying?)
// Edge cases:
//   1. N = 1, a = 5          2. N = 1, a = -5            3. all negative (answer 0)
//   4. the first sample      5. only gem 1 positive       6. primes positive, composites very negative
//   7. a_1 = -(sum of the rest) + 1 (keeping everything is still worth it by exactly 1)
//   8. a_1 = -(sum of the rest) (a tie: 0 either way)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long>& a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const long long B = 1000000000;
    if (mode == "edge") {
        vector<long long> a;
        switch (seed) {
            case 1: a = {5}; break;
            case 2: a = {-5}; break;
            case 3: a.assign(12, -3); break;
            case 4: a = {1, 2, -6, 4, 5, 3}; break;
            case 5: a.assign(12, -1); a[0] = 7; break;
            case 6:
                for (int i = 1; i <= 14; ++i) {
                    bool prime = i > 1;
                    for (int d = 2; d * d <= i; ++d) prime = prime && i % d;
                    a.push_back(prime ? 10 : -B);
                }
                break;
            case 7:
            case 8: {
                a.assign(14, 0);
                long long rest = 0;
                for (int i = 1; i < 14; ++i) rest += a[i] = rnd(1, B);
                a[0] = -rest + (seed == 7 ? 1 : 0);
                if (a[0] < -B) {  // keep |a_1| <= 10^9: scale the rest down
                    rest = 0;
                    for (int i = 1; i < 14; ++i) rest += a[i] = rnd(1, B / 14);
                    a[0] = -rest + (seed == 7 ? 1 : 0);
                }
                break;
            }
            default: return 3;
        }
        print(a);
        return 0;
    }
    if (mode == "max") {
        vector<long long> a(100);
        int kind = seed % 3;
        for (int i = 0; i < 100; ++i) a[i] = kind == 0 ? rnd(-B, B) : kind == 1 ? B : B / 100;
        if (kind == 2) a[0] = -B;
        print(a);
        return 0;
    }
    int n = rnd(1, 16);
    bool big = rnd(0, 3) == 0;
    vector<long long> a(n);
    for (auto& x : a) x = big ? rnd(-B, B) : rnd(-9, 9);
    print(a);
    return 0;
}
