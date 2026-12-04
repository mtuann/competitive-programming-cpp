// Test generator for AtCoder ABC250 G "Stonks" (1 <= N <= 2e5, 1 <= P_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then P_1..P_N.
//   small  N <= 8, P in [1, 6] (ties and repeated peaks)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2e5; prices by seed % 4: 0 random up to 1e9, 1 increasing (profit about 1e14),
//          2 decreasing (profit 0), 3 alternating 1 / 1e9
// Edge cases:
//   1. N = 1 (0)
//   2. sample 1: 2 5 4 3 7 1 8 6 (16)
//   3. sample 2: decreasing 10000 1000 100 10 1 (0)
//   4. sample 3 (2787595378, beyond 32 bits)
//   5. the regret case: 1 2 3 (2): the sale on day 2 must be undone to sell on day 3
//   6. all equal: 5 5 5 5 (0): equal prices give no profit
//   7. two units: 1 1 5 5 (8)
//   8. 1 2 3 3 (3): the sale on day 3 is undone in favor of day 4, and day 2's unit is sold on day 3
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &p) {
    cout << p.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 == p.size() ? '\n' : ' ');
}

bool edge(int k) {
    switch (k) {
        case 1: print({7}); return true;
        case 2: print({2, 5, 4, 3, 7, 1, 8, 6}); return true;
        case 3: print({10000, 1000, 100, 10, 1}); return true;
        case 4: print({300, 1, 4000, 1, 50000, 900000000, 20, 600000, 50000, 300, 50000, 80000000, 900000000, 7000000, 900000000}); return true;
        case 5: print({1, 2, 3}); return true;
        case 6: print({5, 5, 5, 5}); return true;
        case 7: print({1, 1, 5, 5}); return true;
        case 8: print({1, 2, 3, 3}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> p;
    if (mode == "max") {
        const int n = 200000;
        for (int i = 0; i < n; ++i) {
            switch (seed % 4) {
                case 0: p.push_back(rnd(1, 1000000000)); break;
                case 1: p.push_back(1 + (long long)i * 5000); break;
                case 2: p.push_back(1000000000 - (long long)i * 5000); break;
                default: p.push_back(i % 2 ? 1000000000 : 1);
            }
        }
        print(p);
        return 0;
    }
    int n = (int)rnd(1, 8);
    for (int i = 0; i < n; ++i) p.push_back(rnd(1, 6));
    print(p);
    return 0;
}
