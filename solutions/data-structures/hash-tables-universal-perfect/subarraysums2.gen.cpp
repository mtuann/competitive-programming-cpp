// Test generator for CSES 1661 Subarray Sums II (n <= 2e5, -1e9 <= x, a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x" and a_1 .. a_n.
//   small  n <= 10 (readable); value modes: tiny values -2..2 (many equal prefix sums), +-1e9, mixed
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4:
//          0 random values in [-1e9, 1e9], x random
//          1 all values 0 and x = 0: the answer is n(n+1)/2 = 20000100000 (needs long long)
//          2 ANTI-HASH vs the default std::hash without reserve: a_i = 172933, x = -172933. Every prefix
//            sum is a multiple of 172933, a bucket count libstdc++ uses for 85231..172933 keys, so those
//            keys share one bucket and every find/insert walks the whole chain
//          3 ANTI-HASH vs the default hash with reserve(n + 1): a_i = 202409 (the bucket count after
//            reserve(200001)), x = -202409: all 200001 keys in one bucket
//          variants/subarraysums2-default-hash.cpp needs about 22 s (shape 2) and 51 s (shape 3 with
//          reserve) on these; the solution with SplitMixHash needs about 0.01 s.
// Edge cases:
//   1. n = 1, a_1 = x (answer 1)
//   2. n = 1, a_1 != x (answer 0)
//   3. all zeros, x = 0: every subarray counts (n(n+1)/2)
//   4. x = 0 with positive and negative values (equal prefix sums, including S[0] = 0)
//   5. values +-1e9 and x = -1e9 (sums beyond int)
//   6. the sample: 5 7 / 2 -1 3 5 -2 (answer 2)
//   7. all values equal to x (answer n)
//   8. x larger than any reachable sum (answer 0)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long x, const vector<long long> &a) {
    cout << a.size() << ' ' << x << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(5, {5}); return true;
        case 2: print(-5, {5}); return true;
        case 3: print(0, {0, 0, 0, 0, 0, 0}); return true;
        case 4: print(0, {3, -3, 2, -2, 0, 1, -1}); return true;
        case 5: print(-B, {B, -B, -B, B, -B, -B, B}); return true;
        case 6: print(7, {2, -1, 3, 5, -2}); return true;
        case 7: print(4, {4, 4, 4, 4, 4}); return true;
        case 8: print(B, {1, 2, 3, -4, 5}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<long long> a;
    long long x;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 4;
        const long long P = shape == 2 ? 172933 : 202409;
        for (int i = 0; i < N; ++i) a.push_back(shape == 0 ? rnd(-B, B) : shape == 1 ? 0 : P);
        x = shape == 0 ? rnd(-B, B) : shape == 1 ? 0 : -P;
    } else {
        int n = rnd(1, 10);
        int m = rnd(0, 9);
        for (int i = 0; i < n; ++i) a.push_back(m < 5 ? rnd(-2, 2) : m < 7 ? (rnd(0, 1) ? B : -B) : rnd(-9, 9));
        // x: often a real subarray sum, sometimes anything
        int l = rnd(0, n - 1), r = rnd(l, n - 1);
        long long s = 0;
        for (int i = l; i <= r; ++i) s += a[i];
        x = rnd(0, 3) ? (s < -B ? -B : s > B ? B : s) : rnd(-3, 3);
    }
    print(x, a);
    return 0;
}
