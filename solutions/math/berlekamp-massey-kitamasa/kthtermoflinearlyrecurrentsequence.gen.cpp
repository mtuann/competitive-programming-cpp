// Test generator for Library Checker Kth term of Linearly Recurrent Sequence
// (1 <= d <= 10^5, 0 <= k <= 10^18, 0 <= a_i, c_i < 998244353).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "d k", a_0..a_{d-1}, c_1..c_d.
//   small  d <= 8, k <= 300, values small or in the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    d = 10^5 (or near 65536 = the NTT size boundary), k near 10^18; shape by seed % 4
// Edge cases:
//   1. the sample: d = 2, k = 5, Fibonacci from 1 1 (answer 8)
//   2. k = 0 (answer a_0)
//   3. k = d - 1 (the last given term; no reduction at all)
//   4. k = d (the first computed term)
//   5. d = 1, k = 10^18 (a geometric sequence; the special case of the solution)
//   6. d = 2, all c = 0 (every later term is 0)
//   7. d = 3, c = 0 0 1 (a_i = a_{i-3}: the sequence is periodic), k = 10^18
//   8. d = 3, k = 2^40 - 1 (every bit of k set)
//   9. d = 5, all values MOD - 1, k = 10^18
//  10. the page's worked example: d = 3, k = 12, a = 0 1 1, c = 1 0 1 (answer 41)
//  11. d = 2, c_2 = 0 (a zero last coefficient), k = 10^18
//  12. d = 20, random, k = 10^17 (matrix brute force)
//  13. d = 257, random, k = 100000 (NTT sizes just above a power of two; DP brute force)
//  14. d = 1000, random, k = 20000 (many NTT squarings of a large remainder)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

static constexpr long long MOD = 998244353;

static void print(long long k, const vector<long long>& a, const vector<long long>& c) {
    cout << a.size() << ' ' << k << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 == a.size() ? '\n' : ' ');
    for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 == c.size() ? '\n' : ' ');
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long r) { return static_cast<long long>(rng() % r); };
    const long long E18 = 1000000000000000000LL;
    if (mode == "edge") {
        vector<long long> a, c;
        long long k = 0;
        switch (seed) {
            case 1: a = {1, 1}; c = {1, 1}; k = 5; break;
            case 2: a = {4, 5, 6}; c = {1, 2, 3}; k = 0; break;
            case 3: a = {4, 5, 6}; c = {1, 2, 3}; k = 2; break;
            case 4: a = {4, 5, 6}; c = {1, 2, 3}; k = 3; break;
            case 5: a = {7}; c = {3}; k = E18; break;
            case 6: a = {9, 8}; c = {0, 0}; k = E18; break;
            case 7: a = {1, 2, 3}; c = {0, 0, 1}; k = E18; break;
            case 8: a = {1, 2, 3}; c = {4, 5, 6}; k = (1LL << 40) - 1; break;
            case 9: a.assign(5, MOD - 1); c.assign(5, MOD - 1); k = E18; break;
            case 10: a = {0, 1, 1}; c = {1, 0, 1}; k = 12; break;
            case 11: a = {2, 3}; c = {5, 0}; k = E18; break;
            case 12: for (int i = 0; i < 20; ++i) { a.push_back(rnd(MOD)); c.push_back(rnd(MOD)); } k = E18 / 10; break;
            case 13: for (int i = 0; i < 257; ++i) { a.push_back(rnd(MOD)); c.push_back(rnd(MOD)); } k = 100000; break;
            case 14: for (int i = 0; i < 1000; ++i) { a.push_back(rnd(MOD)); c.push_back(rnd(MOD)); } k = 20000; break;
            default: return 3;
        }
        print(k, a, c);
        return 0;
    }
    if (mode == "max") {
        int d = 100000;
        long long k = E18 - rnd(1000);
        switch (seed % 4) {
            case 1: d = 65536 + 1; break;                 // 2d - 1 just above a power of two
            case 2: d = 65536; k = (1LL << 59) - 1; break; // every bit set
            case 3: d = 100000; k = 1LL << 59; break;     // one set bit
            default: break;
        }
        vector<long long> a(d), c(d);
        for (int i = 0; i < d; ++i) { a[i] = rnd(MOD); c[i] = rnd(MOD); }
        print(k, a, c);
        return 0;
    }
    int d = 1 + static_cast<int>(rnd(8));
    long long range = rng() % 2 ? 3 : MOD;
    vector<long long> a(d), c(d);
    for (int i = 0; i < d; ++i) { a[i] = rnd(range); c[i] = rnd(range); }
    print(rnd(301), a, c);
    return 0;
}
