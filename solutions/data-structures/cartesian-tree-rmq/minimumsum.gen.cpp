// Test generator for AtCoder AGC005 B Minimum Sum (1 <= N <= 2e5, a is a permutation of 1..N).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then a_1 .. a_N.
//   small  N <= 12, a random permutation
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2e5; shape by seed % 3: 0 random permutation, 1 increasing (a right spine, depth N - 1),
//          2 the value 1 in the middle and the rest increasing away from it (a "V": the answer needs
//          64-bit products, left * right is about 1e10 for the middle node)
// Edge cases:
//   1. N = 1
//   2. N = 2, both orders
//   3. sample 1 (2 1 3 -> 9)
//   4. sample 2 (1 3 2 4 -> 19)
//   5. sample 3 (5 4 8 1 2 6 7 3 -> 85)
//   6. increasing 1..10
//   7. decreasing 10..1
//   8. the minimum at the first position, the maximum at the last
//   9. N = 3000 increasing: the answer 4.5e9 overflows an int total (still small enough for the brute force)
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

void print(const vector<int> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

vector<int> increasing(int n) {
    vector<int> a(n);
    iota(a.begin(), a.end(), 1);
    return a;
}

bool edge(int c) {
    switch (c) {
        case 1: print({1}); return true;
        case 2: print({2, 1}); return true;
        case 3: print({2, 1, 3}); return true;
        case 4: print({1, 3, 2, 4}); return true;
        case 5: print({5, 4, 8, 1, 2, 6, 7, 3}); return true;
        case 6: print(increasing(10)); return true;
        case 7: { auto a = increasing(10); reverse(a.begin(), a.end()); print(a); return true; }
        case 8: print({1, 4, 2, 5, 3, 6}); return true;
        case 9: print(increasing(3000)); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> a;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        if (shape == 1) a = increasing(N);
        else if (shape == 2) {
            a.assign(N, 0);
            int mid = N / 2, v = 1;
            a[mid] = v++;
            for (int d = 1; v <= N; ++d) {
                if (mid - d >= 0) a[mid - d] = v++;
                if (mid + d < N && v <= N) a[mid + d] = v++;
            }
        } else {
            a = increasing(N);
            shuffle(a.begin(), a.end(), rng);
        }
    } else {
        a = increasing((int)rnd(1, 12));
        shuffle(a.begin(), a.end(), rng);
    }
    print(a);
    return 0;
}
