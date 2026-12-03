// Test generator for VODIVIDE (VOI 2015). Statement: n even, n <= 5000 (subtasks: 30% n <= 5000 with
// a_i = b_i, 30% n <= 20, 40% n <= 5000), 1 <= a_i, b_i <= 400000. The statement does not say who takes
// a pair with equal a; the kit uses equal a only when a_i = b_i (the first subtask), where it does not matter.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then a_1..a_n, then b_1..b_n.
//   small  n in {2, 4, 6, 8, 10}; half: a a random permutation of 1..n, b in [1, 9];
//          half: a_i = b_i in [1, 4] (many equal values)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5000; shape by seed % 4: 1 random distinct a and random b up to 400000, 2 b increasing with a
//          (Son's best coins are the small ones), 3 a_i = b_i with repeats (first subtask), 0 b decreasing with a
// Edge cases:
//   1. n = 2: Son must take the coin with the smaller a
//   2. the largest b sits on the largest a: it always goes to Vinh
//   3. the largest b sits on the smallest a: Son takes it
//   4. b values all equal: every valid pairing is optimal
//   5. the cap floor(p / 2) binds in the middle: a = 1..6, b = 1 9 8 2 7 3
//   6. all values at the limit 400000 with a_i = b_i (every coin equal)
//   7. the statement sample (answer 28)
//   8. a_i = b_i with repeated values
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a, const vector<long long> &b) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); i++) cout << a[i] << (i + 1 == a.size() ? '\n' : ' ');
    for (size_t i = 0; i < b.size(); i++) cout << b[i] << (i + 1 == b.size() ? '\n' : ' ');
}

bool edge(int c) {
    const long long B = 400000;
    switch (c) {
        case 1: print({7, 3}, {5, 8}); return true;
        case 2: print({1, 2, 3, 4}, {1, 2, 3, 100}); return true;
        case 3: print({4, 1, 3, 2}, {1, 100, 2, 3}); return true;
        case 4: print({3, 1, 4, 2, 6, 5}, {5, 5, 5, 5, 5, 5}); return true;
        case 5: print({1, 2, 3, 4, 5, 6}, {1, 9, 8, 2, 7, 3}); return true;
        case 6: print({B, B, B, B}, {B, B, B, B}); return true;
        case 7: print({6, 10, 11, 18, 5, 14}, {1, 7, 6, 12, 15, 1}); return true;
        case 8: print({3, 1, 3, 2, 1, 3, 2, 2}, {3, 1, 3, 2, 1, 3, 2, 2}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    vector<long long> a, b;
    if (mode == "max") {
        const long long V = 400000;
        n = 5000;
        int shape = seed % 4;
        if (shape == 3) {
            for (int i = 0; i < n; i++) a.push_back(rnd(1, V));
            b = a;
        } else {
            vector<long long> pool(V);
            iota(pool.begin(), pool.end(), 1);
            shuffle(pool.begin(), pool.end(), rng);
            a.assign(pool.begin(), pool.begin() + n);  // distinct, in [1, 400000]
            for (int i = 0; i < n; i++) {
                if (shape == 1) b.push_back(rnd(1, V));
                else if (shape == 2) b.push_back(a[i]);
                else b.push_back(V + 1 - a[i]);
            }
        }
    } else {
        n = 2 * (int)rnd(1, 5);
        if (rnd(0, 1)) {
            a.resize(n);
            iota(a.begin(), a.end(), 1);
            shuffle(a.begin(), a.end(), rng);
            for (int i = 0; i < n; i++) b.push_back(rnd(1, 9));
        } else {
            for (int i = 0; i < n; i++) a.push_back(rnd(1, 4));
            b = a;
        }
    }
    print(a, b);
    return 0;
}
