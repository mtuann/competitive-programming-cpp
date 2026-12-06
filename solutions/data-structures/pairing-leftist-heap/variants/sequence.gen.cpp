// Test generator for Luogu P4331 Sequence (n <= 1e6, 0 <= t_i <= 2e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, t_i in 0..12 (many ties, so strictness matters)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e6; shape by seed % 5: 0 random in 0..2e9; 1 strictly decreasing (every step merges, one
//          block of 1e6 at the end); 2 strictly increasing by 2000 (no merge); 3 a sawtooth (blocks grow and
//          merge in waves); 4 all equal to 1e9
// Edge cases:
//   1. n = 1
//   2. all equal: z must still increase (the t_i - i shift)
//   3. strictly decreasing
//   4. already strictly increasing (cost 0)
//   5. zeros: the optimal z goes below 0 (z = -1 0 1 for t = 0 0 0)
//   6. overflow: 2e9 2e9 0 0 0 (cost about 4e9 > 2^31)
//   7. even-length blocks (lower vs upper median)
//   8. zigzag 1 20 2 19 3 18 ...: merges that pop several elements at once
//   9. the statement sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long>& t) {
    string out = to_string(t.size()) + "\n";
    for (long long x : t) out += to_string(x) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({2000000000}); break;
        case 2: print({5, 5, 5, 5, 5, 5}); break;
        case 3: print({30, 25, 20, 11, 10, 3, 0}); break;
        case 4: print({0, 1, 5, 6, 100, 2000000000}); break;
        case 5: print({0, 0, 0}); break;
        case 6: print({2000000000, 2000000000, 0, 0, 0}); break;
        case 7: print({8, 2, 9, 1, 7, 7, 3, 3}); break;
        case 8: {
            vector<long long> t;
            for (int i = 1; i <= 10; ++i) t.push_back(i), t.push_back(21 - i);
            print(t);
            break;
        }
        case 9: print({9, 4, 8, 20, 14, 15, 18}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> t;
    if (mode == "max") {
        const int N = 1000000;
        int shape = seed % 5;
        for (int i = 1; i <= N; ++i) {
            long long x;
            if (shape == 0) x = rnd(0, 2000000000);
            else if (shape == 1) x = 2000000000LL - 2000LL * i + rnd(0, 1999);
            else if (shape == 2) x = 2000LL * i + rnd(0, 1999);
            else if (shape == 3) x = (i % 5000) * 400000LL + rnd(0, 1000);
            else x = 1000000000;
            t.push_back(x);
        }
        print(t);
        return 0;
    }
    int n = rnd(1, 8);
    for (int i = 0; i < n; ++i) t.push_back(rnd(0, 12));
    print(t);
    return 0;
}
