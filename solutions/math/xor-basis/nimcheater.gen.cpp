// Test generator for Kattis Nim Cheater: 2 <= N <= 1000 heaps, 1 <= a_i <= 10^18.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then a_1 .. a_N on one line.
//   small  N 2..6 with a_i 1..8, or N 2..3 with a_i 1..40 (by seed)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1000; by seed % 4: uniform a_i in 1..10^18; all a_i = 10^18; a_i = 2^59 + small
//          (one shared top bit); a_i in 1..10^18 whose XOR is 0 (the "no removal" way counts)
// Edge cases:
//   1. the statement sample 4 5 6 (3)
//   2. N = 2, 1 1 (both heaps must stay: one way, the untouched position)
//   3. N = 2, 1 2 (XOR 3 cannot be fixed: 0)
//   4. 1 2 3: XOR already 0, so leaving everything counts (official solution)
//   5. N = 3, all 1
//   6. 10^18 10^18 1: only heap 3 can change (to 0); answer 1
//   7. 1 2 4 8 (powers of two, a different top bit each)
//   8. 7 7 7 7 7 (all equal, odd count)
//   9. N = 2, 10^18 10^18
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long LIM = 1000000000000000000LL;

void print(const vector<long long> &a) {
    string out = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({4, 5, 6}); break;
        case 2: print({1, 1}); break;
        case 3: print({1, 2}); break;
        case 4: print({1, 2, 3}); break;
        case 5: print({1, 1, 1}); break;
        case 6: print({LIM, LIM, 1}); break;
        case 7: print({1, 2, 4, 8}); break;
        case 8: print({7, 7, 7, 7, 7}); break;
        case 9: print({LIM, LIM}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    if (mode == "max") {
        int n = 1000, shape = (int)(seed % 4);
        for (int i = 0; i < n; ++i) {
            if (shape == 0) a.push_back(rnd(1, LIM));
            else if (shape == 1) a.push_back(LIM);
            else if (shape == 2) a.push_back((1LL << 59) + rnd(0, 1000));
            else a.push_back(rnd(1, LIM));
        }
        while (shape == 3) {  // redraw the last heap until the XOR of all heaps is 0
            long long x = 0;
            for (int i = 0; i + 1 < n; ++i) x ^= a[i];
            if (x >= 1 && x <= LIM) { a[n - 1] = x; break; }
            a[0] = rnd(1, LIM);
        }
        print(a);
        return 0;
    }
    if (seed % 2) {
        int n = (int)rnd(2, 6);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, 8));
    } else {
        int n = (int)rnd(2, 3);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, 40));
    }
    print(a);
    return 0;
}
