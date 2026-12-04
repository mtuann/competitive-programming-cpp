// Test generator for UVa 10304 Optimal Binary Search Tree (1 <= n <= 250, 0 <= f_i <= 100, instances until EOF).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one or more lines "n f_1 .. f_n".
//   small  1..4 instances, n = 1..8, frequencies 0..100 or 0..3 (zeros and ties, so the tie rule and the
//          non-strict monotonicity matter)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    20 instances with n = 250; shape by seed % 4: 0 all 100 (the largest answer), 1 random 0..100,
//          2 increasing, 3 mostly zeros with a few 100s
// Edge cases:
//   1. the statement sample (three lines: 0, 20, 20)   2. n = 1 with f = 0
//   3. all zeros, n = 8 (answer 0, every root ties)     4. one nonzero key at the right end
//   5. increasing 1..8 (a skewed optimum)               6. decreasing 8..1
//   7. all equal 100 x 7 (balanced tree: 100*(0+1+1+2+2+2+2) = 1000)
//   8. zeros between heavy keys 100 0 0 0 100 0 0 0 100
//   9. n = 2, both orders tie (5 5)                     10. 0 100 0 (root in the middle)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &a) {
    cout << a.size();
    for (int x : a) cout << ' ' << x;
    cout << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print({5}); print({10, 10, 10}); print({5, 10, 20}); return true;
        case 2: print({0}); return true;
        case 3: print(vector<int>(8, 0)); return true;
        case 4: print({0, 0, 0, 0, 0, 0, 0, 7}); return true;
        case 5: print({1, 2, 3, 4, 5, 6, 7, 8}); return true;
        case 6: print({8, 7, 6, 5, 4, 3, 2, 1}); return true;
        case 7: print(vector<int>(7, 100)); return true;
        case 8: print({100, 0, 0, 0, 100, 0, 0, 0, 100}); return true;
        case 9: print({5, 5}); return true;
        case 10: print({0, 100, 0}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 250;
        int shape = (int)(seed % 4);
        for (int t = 0; t < 20; ++t) {
            vector<int> a(N);
            for (int i = 0; i < N; ++i) {
                if (shape == 0) a[i] = 100;
                else if (shape == 1) a[i] = rnd(0, 100);
                else if (shape == 2) a[i] = i * 100 / (N - 1);
                else a[i] = rnd(0, 19) == 0 ? 100 : 0;
            }
            print(a);
        }
        return 0;
    }
    int instances = rnd(1, 4);
    for (int t = 0; t < instances; ++t) {
        int n = rnd(1, 8), hi = rnd(0, 1) ? 3 : 100;
        vector<int> a(n);
        for (auto &x : a) x = rnd(0, hi);
        print(a);
    }
    return 0;
}
