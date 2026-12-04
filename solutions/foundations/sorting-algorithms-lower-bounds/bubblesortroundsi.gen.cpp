// Test generator for CSES 3151 Bubble Sort Rounds I (1 <= n <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1..x_n.
//   small  n = 1..10, values 1..5 (many equal) or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random 1..1e9, 1 reverse sorted (n - 1 rounds),
//          2 all equal (0), 3 sorted then the minimum moved to the end (n - 1 rounds)
// Edge cases:
//   1. n = 1 (0)                     2. sample 3 2 4 1 4 (3)
//   3. sorted 1 2 3 4 5 (0)           4. all equal 7 7 7 (0)
//   5. reverse 5 4 3 2 1 (4)          6. smallest last: 2 3 4 5 1 (4)
//   7. largest first: 5 1 2 3 4 (1)   8. equal values in front of a small one: 3 3 3 1 (3)
//   9. two equal pairs: 2 1 2 1 (2)
//  10. thirty 2s, a 1, thirty 2s (30)  11. fifty equal values (0)
//  (10 and 11 are long enough that std::sort leaves insertion sort, so an UNSTABLE sort of the
//   indices breaks the formula max_i (i - pos[i]))
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    string out = to_string(a.size()) + '\n';
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? ' ' : '\n');
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({1000000000}); return true;
        case 2: print({3, 2, 4, 1, 4}); return true;
        case 3: print({1, 2, 3, 4, 5}); return true;
        case 4: print({7, 7, 7}); return true;
        case 5: print({5, 4, 3, 2, 1}); return true;
        case 6: print({2, 3, 4, 5, 1}); return true;
        case 7: print({5, 1, 2, 3, 4}); return true;
        case 8: print({3, 3, 3, 1}); return true;
        case 9: print({2, 1, 2, 1}); return true;
        case 10: {
            vector<long long> a(61, 2);
            a[30] = 1;
            print(a);
            return true;
        }
        case 11: print(vector<long long>(50, 9)); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 200000;
        vector<long long> a(n);
        int shape = (int)(seed % 4);
        for (auto &v : a) v = rnd(1, 1000000000);
        if (shape == 1) sort(a.rbegin(), a.rend());
        if (shape == 2) fill(a.begin(), a.end(), 5);
        if (shape == 3) {
            sort(a.begin(), a.end());
            rotate(a.begin(), a.begin() + 1, a.end());
        }
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 10);
    long long hi = rnd(0, 2) ? 5 : 1000000000;
    vector<long long> a(n);
    for (auto &v : a) v = rnd(1, hi);
    print(a);
    return 0;
}
