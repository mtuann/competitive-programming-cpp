// Test generator for CSES 1623 Apple Division (1 <= n <= 20, 1 <= p_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then p_1 .. p_n.
//   small  n between 1 and 10 (readable); one test in three uses weights up to 1e9 (int overflow)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 20 (2^20 masks); shape by seed % 3: 0 random weights, 1 all 1e9, 2 distinct powers of two
// Edge cases:
//   1. n = 1, p = 1: one group stays empty (answer 1)
//   2. n = 1, p = 1e9 (answer 1e9)
//   3. n = 2, equal weights (answer 0)
//   4. n = 2, weights 1 and 1e9 (answer 999999999)
//   5. n = 20, all weights 1e9: total 2e10 overflows int (answer 0)
//   6. n = 19, all weights 1e9: an odd count (answer 1e9)
//   7. n = 20, weights 1, 2, 4, ..., 2^19: only one split is best (answer 1)
//   8. n = 20, all weights 1 (answer 0)
//   9. n = 4, one weight larger than all others together: 1 2 3 100 (answer 94)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &p) {
    cout << p.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    vector<long long> p;
    switch (c) {
        case 1: p = {1}; break;
        case 2: p = {B}; break;
        case 3: p = {5, 5}; break;
        case 4: p = {1, B}; break;
        case 5: p.assign(20, B); break;
        case 6: p.assign(19, B); break;
        case 7: for (int i = 0; i < 20; ++i) p.push_back(1LL << i); break;
        case 8: p.assign(20, 1); break;
        case 9: p = {1, 2, 3, 100}; break;
        default: return false;
    }
    print(p);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> p;
    if (mode == "max") {
        for (int i = 0; i < 20; ++i) {
            int shape = seed % 3;
            p.push_back(shape == 0 ? rnd(1, 1000000000) : shape == 1 ? 1000000000 : 1LL << i);
        }
    } else {
        int n = rnd(1, 10);
        long long hi = rnd(0, 2) == 0 ? 1000000000 : 9;
        for (int i = 0; i < n; ++i) p.push_back(rnd(1, hi));
    }
    print(p);
    return 0;
}
