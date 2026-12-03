// Test generator for CSES 1097 Removal Game (1 <= n <= 5000, -1e9 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1..x_n.
//   small  n = 1..12, values -9..20 (sometimes 1..3, many ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5000; shape by seed % 4: 0 all 1e9 (answer 2.5e12), 1 random in [-1e9, 1e9],
//          2 all -1e9 (the most negative answer), 3 alternating 1e9 / 1 (greedy "take the larger end" loses)
// Edge cases:
//   1. n = 1                       2. n = 1, negative value
//   3. sample 4 5 1 3 (8)          4. greedy trap 2 100 1 1 (taking the larger end, 2, loses: answer 101)
//   5. all equal, even n            6. all equal, odd n
//   7. n = 2 with 1e9 and -1e9      8. ten values of 1e9 (sum 1e10 > int)
//   9. mixed signs -5 3 -2 8 -1 4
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

bool edge(int k) {
    const long long G = 1000000000LL;
    switch (k) {
        case 1: print({7}); return true;
        case 2: print({-7}); return true;
        case 3: print({4, 5, 1, 3}); return true;
        case 4: print({2, 100, 1, 1}); return true;
        case 5: print({5, 5, 5, 5}); return true;
        case 6: print({5, 5, 5, 5, 5}); return true;
        case 7: print({G, -G}); return true;
        case 8: print(vector<long long>(10, G)); return true;
        case 9: print({-5, 3, -2, 8, -1, 4}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long G = 1000000000LL;
    if (mode == "max") {
        const int N = 5000;
        vector<long long> a(N);
        int shape = (int)(seed % 4);
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a[i] = G;
            else if (shape == 1) a[i] = rnd(-G, G);
            else if (shape == 2) a[i] = -G;
            else a[i] = i % 2 ? 1 : G;
        }
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 12);
    bool tiny = rnd(0, 2) == 0;
    vector<long long> a(n);
    for (auto &x : a) x = tiny ? rnd(1, 3) : rnd(-9, 20);
    print(a);
    return 0;
}
