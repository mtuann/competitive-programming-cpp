// Test generator for Codeforces 1324D - Pair of Topics.
// Limits: 2 <= n <= 2 * 10^5, 1 <= a_i, b_i <= 10^9.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 2..9, a_i and b_i in 1..5 (many ties c_i + c_j = 0)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2 * 10^5; by (seed - 1) % 3: random a_i, b_i up to 10^9; a_i = 10^9, b_i = 1 for all
//          (every pair is good: n(n-1)/2 = 19999900000 needs 64 bits); a_i = b_i for all (answer 0)
// Edge cases:
//   1. n = 2, a good pair (answer 1)
//   2. n = 2, a tie a_i + a_j = b_i + b_j (answer 0: the inequality is strict)
//   3. the first statement sample (answer 7)
//   4. the second statement sample (answer 0)
//   5. one very positive c with many slightly negative ones: c = 5, -1, -1, -1, -1 (answer 4)
//   6. extreme values: a_i = 10^9, b_i = 1 and a_i = 1, b_i = 10^9 mixed
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a, const vector<long long> &b) {
    string out = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    for (size_t i = 0; i < b.size(); ++i) out += to_string(b[i]) + (i + 1 < b.size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}

bool edge(int id) {
    switch (id) {
    case 1: print({3, 2}, {1, 1}); return true;
    case 2: print({1, 4}, {2, 3}); return true;
    case 3: print({4, 8, 2, 6, 2}, {4, 5, 4, 1, 3}); return true;
    case 4: print({1, 3, 2, 4}, {1, 3, 2, 4}); return true;
    case 5: print({6, 1, 1, 1, 1}, {1, 2, 2, 2, 2}); return true;
    case 6: print({1000000000, 1, 1000000000, 1, 1}, {1, 1000000000, 1, 1000000000, 1}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    int seed = argc > 1 ? atoi(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 29);
    if (mode == "edge") return edge(seed) ? 0 : 3;
    int n = mode == "max" ? 200000 : (int)rnd(2, 9);
    vector<long long> a(n), b(n);
    int shape = mode == "max" ? (seed - 1) % 3 : 0;
    for (int i = 0; i < n; ++i) {
        if (mode != "max") {
            a[i] = rnd(1, 5);
            b[i] = rnd(1, 5);
        } else if (shape == 0) {
            a[i] = rnd(1, 1000000000);
            b[i] = rnd(1, 1000000000);
        } else if (shape == 1) {
            a[i] = 1000000000;
            b[i] = 1;
        } else {
            a[i] = b[i] = rnd(1, 1000000000);
        }
    }
    print(a, b);
    return 0;
}
