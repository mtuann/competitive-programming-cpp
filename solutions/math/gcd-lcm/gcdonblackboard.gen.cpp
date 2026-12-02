// Test generator for AtCoder ABC125 C GCD on Blackboard (2 <= N <= 1e5, 1 <= A_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then A_1 .. A_N.
//   small  N <= 8, values = (common factor g) * (small cofactor), so answers above 1 are frequent
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5; shape by seed % 3: 0 random up to 1e9, 1 multiples of 999999 except one, 2 all 1e9
// Edge cases:
//   1. N = 2 (remove one, the other alone remains: answer is the larger value)
//   2. all values equal
//   3. one outlier 1 among multiples of 6: removing it gives 6
//   4. pairwise coprime values: answer 1
//   5. the outlier is the first element; 6. the outlier is the last element
//   7. values 1e9 and 5e8 (largest values)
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
    switch (c) {
        case 1: print({7, 12}); return true;
        case 2: print({5, 5, 5, 5}); return true;
        case 3: print({12, 18, 1, 24}); return true;
        case 4: print({2, 3, 5, 7}); return true;
        case 5: print({7, 10, 20, 30}); return true;
        case 6: print({10, 20, 30, 7}); return true;
        case 7: print({1000000000, 500000000, 1000000000}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    if (mode == "max") {
        int shape = seed % 3;
        const int N = 100000;
        for (int i = 0; i < N; ++i)
            a.push_back(shape == 0 ? rnd(1, 1000000000) : shape == 1 ? 999999 * rnd(1, 1000) : 1000000000);
        if (shape == 1) a[rnd(0, N - 1)] = 999983;
    } else {
        int n = rnd(2, 8);
        long long g = rnd(1, 12);
        for (int i = 0; i < n; ++i) a.push_back(g * rnd(1, 9));
        if (rnd(0, 1)) a[rnd(0, n - 1)] = rnd(1, 100);
    }
    print(a);
    return 0;
}
