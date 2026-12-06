// Test generator for CSES 1163 Traffic Lights (1 <= x <= 1e9, 1 <= n <= 2e5, 0 < p_i < x, positions distinct).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "x n" and the n positions.
//   small  x <= 30 (readable), n random up to x - 1
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random positions in x = 1e9, 1 positions 1, 2, 3, ... in order
//          (the longest passage is always at the right end), 2 binary-split order (every light halves a gap)
// Edge cases:
//   1. x = 2, one light at 1 (two equal gaps of 1)
//   2. a light next to the left end (p = 1) and next to the right end (p = x - 1)
//   3. equal gaps everywhere: x = 8, lights 4, 2, 6 (the multiset holds 2 2 2 2: erase ONE copy)
//   4. the maximum stays the same while smaller gaps are split
//   5. every position filled: x = 6, lights 1..5 in a shuffled order (answer ends at 1)
//   6. x = 1e9 with lights near both ends (values near the int limit, differences still fit)
//   7. the sample: x = 8, lights 3 6 2
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long x, const vector<long long> &p) {
    cout << x << ' ' << p.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {1}); return true;
        case 2: print(10, {1, 9, 5}); return true;
        case 3: print(8, {4, 2, 6}); return true;
        case 4: print(20, {15, 3, 1, 2, 17}); return true;
        case 5: print(6, {3, 5, 1, 4, 2}); return true;
        case 6: print(1000000000, {1, 999999999, 2, 999999998}); return true;
        case 7: print(8, {3, 6, 2}); return true;
    }
    return false;
}

vector<long long> distinct_positions(long long x, int n) {
    set<long long> s;
    while ((int)s.size() < n) s.insert(rnd(1, x - 1));
    vector<long long> p(s.begin(), s.end());
    shuffle(p.begin(), p.end(), rng);
    return p;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 200000;
        if (seed % 3 == 0) {
            print(1000000000, distinct_positions(1000000000, n));
        } else if (seed % 3 == 1) {
            vector<long long> p(n);
            for (int i = 0; i < n; ++i) p[i] = i + 1;
            print(1000000000, p);
        } else {
            // breadth-first halving of [0, 2^18]: every light splits one of the longest gaps
            const long long x = 1LL << 18;
            vector<long long> p;
            for (long long len = x; len > 1 && (int)p.size() < n; len /= 2)
                for (long long a = 0; a + len <= x && (int)p.size() < n; a += len) p.push_back(a + len / 2);
            print(x, p);
        }
        return 0;
    }
    long long x = rnd(2, 30);
    int n = (int)rnd(1, x - 1);
    print(x, distinct_positions(x, n));
    return 0;
}
