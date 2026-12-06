// Test generator for VNOJ CRYPTKEY (VOI 2015 Day 1): T tests, each "n", a_1 .. a_n, then k
// (k <= 1e12; n <= 5e4 as in the repo note; a_i assumed <= 1e12).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 3, n <= 5, a_i <= 36, k <= 72 (half of the k are taken from products/gcds of inputs)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 5, n = 5e4, a_i and k near 1e12 with shared prime powers (answers YES and NO)
// Edge cases:
//   1. k = 1 with gcd of all = 1 (YES) and with gcd of all = 2 (NO)
//   2. k equals an input value (YES with no operation)
//   3. k = lcm of two inputs (12 from 4 and 6) and k = gcd of two inputs (2 from 4 and 6)
//   4. the needed prime power never occurs: k = 8 from 4 and 6 (NO)
//   5. every number keeping 2^3 also carries 3: k = 8 from 24 and 48 (NO)
//   6. n = 1, k different from a_1 (NO)
//   7. a large prime k = 999999999989 that equals one input (YES), and k = 999983 dividing no input (NO)
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Test { vector<long long> a; long long k; };

void print(const vector<Test> &ts) {
    cout << ts.size() << '\n';
    for (const auto &t : ts) {
        cout << t.a.size() << '\n';
        for (size_t i = 0; i < t.a.size(); ++i) cout << t.a[i] << (i + 1 < t.a.size() ? ' ' : '\n');
        cout << t.k << '\n';
    }
}

bool edge(int c) {
    switch (c) {
        case 1: print({{{6, 10, 15}, 1}, {{4, 6, 10}, 1}}); return true;
        case 2: print({{{9, 12, 30}, 12}}); return true;
        case 3: print({{{4, 6}, 12}, {{4, 6}, 2}}); return true;
        case 4: print({{{4, 6}, 8}}); return true;
        case 5: print({{{24, 48}, 8}, {{24, 40}, 8}}); return true;
        case 6: print({{{10}, 5}}); return true;
        case 7: print({{{999999999989LL, 2}, 999999999989LL}, {{999999999989LL, 2}, 999983}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Test> ts;
    if (mode == "max") {
        const long long base[] = {2LL * 2 * 3 * 5 * 7 * 11 * 13, 999983LL, 1000003LL};
        for (int t = 0; t < 5; ++t) {
            Test x;
            for (int i = 0; i < 50000; ++i) x.a.push_back(base[t % 3] * rnd(1, 900000));
            x.k = t == 0 ? x.a[0] : base[t % 3] * rnd(1, 900000);
            ts.push_back(x);
        }
    } else {
        int T = rnd(1, 3);
        for (int t = 0; t < T; ++t) {
            Test x;
            int n = rnd(1, 5);
            for (int i = 0; i < n; ++i) x.a.push_back(rnd(1, 36));
            if (rnd(0, 1)) {
                long long u = x.a[rnd(0, n - 1)], v = x.a[rnd(0, n - 1)];
                x.k = rnd(0, 1) ? gcd(u, v) : u / gcd(u, v) * v;
            } else {
                x.k = rnd(1, 72);
            }
            ts.push_back(x);
        }
    }
    print(ts);
    return 0;
}
