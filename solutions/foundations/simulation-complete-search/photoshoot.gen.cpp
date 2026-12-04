// Test generator for Photoshoot (USACO 988): 2 <= n <= 1000, b_i = a_i + a_{i+1} for a hidden permutation a of 1..n
// (so a solution always exists, as the statement guarantees).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then b_1 .. b_{n-1}.
//   small  2 <= n <= 8 (the brute force tries all n! permutations)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000; shape by seed % 3: 0 a random permutation, 1 a random permutation starting with n
//          (the solution tries every first value), 2 n, 1, n - 1, 2, ... (zigzag)
// Edge cases:
//   1. the USACO sample (answer 3 1 5 2 4)
//   2. n = 2, b = 3 (answer 1 2)
//   3. n = 3, b = 3 4: first value 1 gives 1 2 2, in range but not a permutation (answer 2 1 3)
//   4. n = 5, b = 3 5 7 8: first value 1 gives 1 2 3 4 4, a repeat only at the very end (answer 2 1 4 3 5)
//   5. n = 8, hidden a = 8 7 6 5 4 3 2 1: the answer starts with the largest value
//   6. n = 8, hidden a = 1 2 ... 8
//   7. n = 8, hidden a = 8 1 7 2 6 3 5 4 (zigzag, the answer starts with 8)
//   8. n = 7, hidden a = 4 1 7 2 6 3 5: first values 1, 2, 3 stay inside 1..7 and fail only by a repeated value
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print_from(const vector<int> &a) {
    int n = (int)a.size();
    cout << n << '\n';
    for (int i = 0; i + 1 < n; ++i) cout << a[i] + a[i + 1] << (i + 2 < n ? ' ' : '\n');
}

vector<int> random_perm(int n) {
    vector<int> a(n);
    iota(a.begin(), a.end(), 1);
    shuffle(a.begin(), a.end(), rng);
    return a;
}

bool edge(int c) {
    switch (c) {
        case 1: print_from({3, 1, 5, 2, 4}); break;
        case 2: print_from({1, 2}); break;
        case 3: print_from({2, 1, 3}); break;
        case 4: print_from({2, 1, 4, 3, 5}); break;
        case 5: print_from({8, 7, 6, 5, 4, 3, 2, 1}); break;
        case 6: print_from({1, 2, 3, 4, 5, 6, 7, 8}); break;
        case 7: print_from({8, 1, 7, 2, 6, 3, 5, 4}); break;
        case 8: print_from({4, 1, 7, 2, 6, 3, 5}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 1000;
        int shape = (int)(seed % 3);
        vector<int> a;
        if (shape == 2) {
            for (int lo = 1, hi = n; lo <= hi; ++lo, --hi) {
                a.push_back(hi);
                if (lo < hi) a.push_back(lo);
            }
        } else {
            a = random_perm(n);
            if (shape == 1) swap(a[0], *find(a.begin(), a.end(), n));
        }
        print_from(a);
        return 0;
    }
    print_from(random_perm(rnd(2, 8)));
    return 0;
}
