// Test generator for CF 888E Maximum Subsequence (1 <= n <= 35, 1 <= m <= 1e9, 1 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then a_1 .. a_n.
//   small  n = 1..12; m = 1..20 with a_i = 1..30, or m and a_i up to 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 35; shape by (seed - 1) % 3: 0 random m and a_i up to 1e9, 1 m = 1e9 and a_i near 1e9
//          (sums near 3.5e10, beyond int), 2 m = 999999937 (prime) and a_i random up to 1e9
// Edge cases:
//   1. first sample (answer 3)
//   2. second sample (answer 19)
//   3. m = 1 (answer 0)
//   4. every a_i a multiple of m (answer 0)
//   5. n = 1, a_1 < m (answer a_1)
//   6. n = 1, a_1 > m (answer a_1 mod m)
//   7. m - 1 reachable only with elements of both halves
//   8. n = 35, every a_i = 1e9, m = 1e9 - 1 (residue 1 each, answer 35)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long m, const vector<long long> &a) {
    cout << a.size() << ' ' << m << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int id) {
    switch (id) {
    case 1: print(4, {5, 2, 4, 1}); return true;
    case 2: print(20, {199, 41, 299}); return true;
    case 3: print(1, {7, 1000000000, 3}); return true;
    case 4: print(7, {14, 7, 21, 700000000, 49}); return true;
    case 5: print(1000000000, {999999999}); return true;
    case 6: print(10, {1000000000 - 3}); return true;
    case 7: print(100, {30, 40, 2, 8, 50, 19}); return true;
    case 8: print(999999999, vector<long long>(35, 1000000000)); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    long long m;
    if (mode == "max") {
        int shape = (int)((seed - 1) % 3);
        m = shape == 0 ? rnd(1, 1000000000) : shape == 1 ? 1000000000 : 999999937;
        for (int i = 0; i < 35; ++i) a.push_back(shape == 1 ? rnd(999000000, 1000000000) : rnd(1, 1000000000));
    } else {
        int n = (int)rnd(1, 12);
        bool tiny = rnd(0, 1);
        m = tiny ? rnd(1, 20) : rnd(1, 1000000000);
        for (int i = 0; i < n; ++i) a.push_back(tiny ? rnd(1, 30) : rnd(1, 1000000000));
    }
    print(m, a);
    return 0;
}
