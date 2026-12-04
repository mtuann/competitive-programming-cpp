// Test generator for CSES 1073 Towers (1 <= n <= 2e5, 1 <= k_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then k_1 .. k_n.
//   small  n <= 8; values 1..4 in most tests (many equal cubes, the hard part), otherwise 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 5: 0 random values, 1 strictly increasing (n towers: a scan over
//          all tops would be quadratic), 2 strictly decreasing (one tower), 3 all equal (n towers),
//          4 the block "2 3 1 2" repeated with growing offsets (breaks the "largest top" rule)
// Edge cases:
//   1. n = 1
//   2. 1 1: equal cubes cannot stack (answer 2); lower_bound or a set instead of a multiset gives 1
//   3. 2 1: one tower
//   4. 1 2: two towers
//   5. the CSES sample 3 8 2 1 5 (answer 2); the "largest top" rule gives 3
//   6. 2 3 1 2 (answer 2): the smallest input that breaks the "largest top" rule (it opens 3 towers)
//   7. 3 2 3 2: two towers with equal tops 2 and 2 (a set keeps only one of them)
//   8. ten equal cubes (10 towers)
//   9. 12 strictly decreasing cubes (1 tower)
//  10. 12 strictly increasing cubes (12 towers)
//  11. 1e9 and 1 alternating, n = 6 (values at both limits)
//  12. 5 4 3 4 3 2 3 2 1: staircase with repeats (answer 3)
//  13. 2 4 3 1 2 (answer 2): the smallest input that breaks the "tallest tower" rule, which passes the sample
#include <algorithm>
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

bool edge(int c) {
    const long long B = 1000000000;
    vector<long long> a;
    switch (c) {
        case 1: a = {7}; break;
        case 2: a = {1, 1}; break;
        case 3: a = {2, 1}; break;
        case 4: a = {1, 2}; break;
        case 5: a = {3, 8, 2, 1, 5}; break;
        case 6: a = {2, 3, 1, 2}; break;
        case 7: a = {3, 2, 3, 2}; break;
        case 8: a.assign(10, 5); break;
        case 9: for (int i = 12; i >= 1; --i) a.push_back(i); break;
        case 10: for (int i = 1; i <= 12; ++i) a.push_back(i); break;
        case 11: a = {B, 1, B, 1, B, 1}; break;
        case 12: a = {5, 4, 3, 4, 3, 2, 3, 2, 1}; break;
        case 13: a = {2, 4, 3, 1, 2}; break;
        default: return false;
    }
    print(a);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<long long> a;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 5;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a.push_back(rnd(1, B));
            else if (shape == 1) a.push_back(i + 1);
            else if (shape == 2) a.push_back(B - i);
            else if (shape == 3) a.push_back(B);
            else {
                static const int block[4] = {2, 3, 1, 2};
                a.push_back(1 + 3LL * (i / 4) + block[i % 4]);  // blocks rise, so they do not interact much
            }
        }
    } else {
        int n = (int)rnd(1, 8);
        long long hi = rnd(0, 4) == 0 ? B : 4;
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, hi));
    }
    print(a);
    return 0;
}
