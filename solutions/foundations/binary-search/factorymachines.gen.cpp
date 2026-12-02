// Test generator for CSES 1620 Factory Machines (n <= 2e5 machines, t <= 1e9 products, k_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n t", then k_1 .. k_n.
//   small  n <= 5, t <= 20, k_i <= 10 (readable); one test in four has k_i near 1e9 and t <= 2000,
//          so the answer passes 2^31 and int bugs show up (t stays small for the brute force)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    the real limits; the shape depends on seed % 4:
//          0 random k_i, 1 every k_i = 1e9, 2 one machine with k = 1e9 (answer 1e18), 3 every k_i = 1
// Edge cases:
//   1. n = 1, t = 1, k = 1: the smallest input (answer 1)
//   2. n = 1, t = 1, k = 1e9: the answer is the largest k (answer 1e9)
//   3. n = 1, t = 2000, k = 1e9: the answer 2e12 overflows int
//   4. t = 1 < n = 5: most machines stay idle (answer 1)
//   5. all machines equal (k = 7), t = 3 = n: every machine makes one product (answer 7)
//   6. three machines with k = 1, t = 100000: many products, tiny k (answer 33334)
//   7. one fast and one useless machine (k = 1 and 1e9), t = 10 (answer 10)
//   8. four machines with k = 1e9, t = 1000 (answer 2.5e11)
//   9. k = 2 3 6, t = 12: several machines finish at the same moment (answer 12)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long t, const vector<long long> &k) {
    cout << k.size() << ' ' << t << '\n';
    for (size_t i = 0; i < k.size(); ++i) cout << k[i] << (i + 1 < k.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(1, {1}); return true;
        case 2: print(1, {B}); return true;
        case 3: print(2000, {B}); return true;
        case 4: print(1, {5, 4, 3, 2, 1}); return true;
        case 5: print(3, {7, 7, 7}); return true;
        case 6: print(100000, {1, 1, 1}); return true;
        case 7: print(10, {1, B}); return true;
        case 8: print(1000, {B, B, B, B}); return true;
        case 9: print(12, {2, 3, 6}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> k;
    long long t;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        t = B;
        int shape = seed % 4;
        if (shape == 2) k = {B};
        else
            for (int i = 0; i < N; ++i) k.push_back(shape == 0 ? rnd(1, B) : shape == 1 ? B : 1);
    } else {
        int n = rnd(1, 5);
        bool big = rnd(0, 3) == 0;
        t = big ? rnd(1, 2000) : rnd(1, 20);
        for (int i = 0; i < n; ++i) k.push_back(big ? rnd(100000000, 1000000000) : rnd(1, 10));
    }
    print(t, k);
    return 0;
}
