// Test generator for CSES 1081 Common Divisors (2 <= n <= 2e5, 1 <= x_i <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1 .. x_n.
//   small  n <= 8, values <= 60 (readable)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random up to 1e6, 1 distinct primes near 1e6 (answer 1, the
//          scan of every d runs to the end), 2 all values 1e6
// Edge cases:
//   1. n = 2, coprime: answer 1
//   2. n = 2, equal values: the answer is the value itself
//   3. two copies of 1e6 (largest possible answer)
//   4. values 1 and 1
//   5. the best pair is not the two largest values: 9 10 21 (gcd(9, 21) = 3)
//   6. one value divides another: 7 49 50
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print({4, 9}); return true;
        case 2: print({6, 6}); return true;
        case 3: print({1000000, 1000000}); return true;
        case 4: print({1, 1}); return true;
        case 5: print({9, 10, 21}); return true;
        case 6: print({7, 49, 50}); return true;
    }
    return false;
}

bool is_prime(int x) {
    if (x < 2) return false;
    for (int d = 2; d * d <= x; ++d)
        if (x % d == 0) return false;
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> a;
    if (mode == "max") {
        int shape = seed % 3;
        const int N = 200000;
        if (shape == 1) {
            for (int x = 1000000; (int)a.size() < 60000; --x)
                if (is_prime(x)) a.push_back(x);
            while ((int)a.size() < N) a.push_back(1);
        } else {
            for (int i = 0; i < N; ++i) a.push_back(shape == 0 ? (int)rnd(1, 1000000) : 1000000);
        }
    } else {
        int n = rnd(2, 8);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, 60));
    }
    print(a);
    return 0;
}
