// Test generator for Codeforces 722C Destroying Array (1 <= n <= 1e5, 0 <= a_i <= 1e9, the destruction
// order is a permutation of 1..n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, the array, the permutation.
//   small  n <= 8, values 0..9 (zeros are common), a random order
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 3: 0 random values and a random order, 1 all values 1e9 destroyed
//          from the middle outwards (sums near 1e14, one segment shrinks from both ends), 2 values 1e9
//          destroyed left to right (the restorations build one long chain from the right)
// Edge cases:
//   1. the first Codeforces sample (answers 5 4 3 0)
//   2. n = 1, a = 0 (the only answer is 0)
//   3. n = 1, a = 1e9
//   4. all zeros, n = 6 (every answer is 0: a zero-sum segment is still a segment)
//   5. n = 10, all a_i = 1e9 (the first answer 9e9 does not fit in 32 bits)
//   6. destruction order 1, 2, ..., n (the alive part is always one suffix)
//   7. destruction order n, n - 1, ..., 1 (always one prefix)
//   8. odd positions first, then even (many isolated single elements, merges only at the end)
//   9. from the middle outwards (the two ends survive longest)
//  10. the third Codeforces sample (equal values, the best segment moves around)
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

void print(const vector<long long> &a, const vector<int> &p) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << " \n"[i + 1 == a.size()];
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << " \n"[i + 1 == p.size()];
}

vector<int> increasing(int n) {
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    return p;
}

vector<int> middle_out(int n) {
    vector<int> p;
    int l = (n + 1) / 2, r = l + 1;
    while ((int)p.size() < n) {
        if (l >= 1) p.push_back(l--);
        if (r <= n) p.push_back(r++);
    }
    return p;
}

bool edge(int c) {
    vector<long long> rand_vals = {3, 0, 7, 2, 9, 4, 1, 8};
    switch (c) {
        case 1: print({1, 3, 2, 5}, {3, 4, 1, 2}); return true;
        case 2: print({0}, {1}); return true;
        case 3: print({1000000000}, {1}); return true;
        case 4: print(vector<long long>(6, 0), {4, 1, 6, 2, 5, 3}); return true;
        case 5: print(vector<long long>(10, 1000000000), {10, 1, 5, 3, 8, 2, 9, 4, 7, 6}); return true;
        case 6: print(rand_vals, increasing(8)); return true;
        case 7: {
            vector<int> p = increasing(8);
            reverse(p.begin(), p.end());
            print(rand_vals, p);
            return true;
        }
        case 8: print(rand_vals, {1, 3, 5, 7, 2, 4, 6, 8}); return true;
        case 9: print(rand_vals, middle_out(8)); return true;
        case 10: print({5, 5, 4, 4, 6, 6, 5, 5}, {5, 2, 8, 7, 1, 3, 4, 6}); return true;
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
    vector<long long> a;
    vector<int> p;
    if (mode == "max") {
        n = 100000;
        int shape = seed % 3;
        if (shape == 0) {
            for (int i = 0; i < n; ++i) a.push_back(rnd(0, 1000000000));
            p = increasing(n);
            shuffle(p.begin(), p.end(), rng);
        } else {
            a.assign(n, 1000000000);
            p = shape == 1 ? middle_out(n) : increasing(n);
        }
    } else {
        n = rnd(1, 8);
        for (int i = 0; i < n; ++i) a.push_back(rnd(0, 3) == 0 ? 0 : rnd(0, 9));
        p = increasing(n);
        shuffle(p.begin(), p.end(), rng);
    }
    print(a, p);
    return 0;
}
