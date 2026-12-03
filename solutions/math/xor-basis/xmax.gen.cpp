// Test generator for SPOJ XMAX XOR Maximization: N <= 10^5 integers, 1 <= a_i <= 10^18, one per line.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..12; values 1..63 (many dependent vectors) or 1..10^18, chosen per seed
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5; by seed % 3: uniform values in 1..10^18; XORs of 20 random base values (a
//          rank-20 basis hidden in many dependent numbers); values sharing the top bit 2^59
// Edge cases:
//   1. the statement sample (7)
//   2. 8 9 5 (13, the top basis vector must be reduced by a lower one)
//   3. n = 1 with a_1 = 10^18
//   4. all values equal
//   5. the powers of two 2^45..2^59 (the answer 2^60 - 2^45 is above 10^18)
//   6. the topic page's worked example 8 2 14 12 (14; 12 is dependent, the vector 2 is skipped)
//   7. 1 2 3 (3 is dependent; the answer 3)
//   8. 10^18 and 10^18 - 1 (the answer is 10^18; their XOR is only 524287)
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
    for (long long x : a) out += to_string(x) + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 2, 4}); break;
        case 2: print({8, 9, 5}); break;
        case 3: print({LIM}); break;
        case 4: print({LIM - 7, LIM - 7, LIM - 7, LIM - 7}); break;
        case 5: {
            vector<long long> a;
            for (int b = 45; b < 60; ++b) a.push_back(1LL << b);
            print(a);
            break;
        }
        case 6: print({8, 2, 14, 12}); break;
        case 7: print({1, 2, 3}); break;
        case 8: print({LIM, LIM - 1}); break;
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
        int n = 100000, kind = seed % 3;
        vector<long long> base(20);
        for (auto &b : base) b = rnd(1, LIM >> 1);
        while ((int)a.size() < n) {
            long long x;
            if (kind == 0) x = rnd(1, LIM);
            else if (kind == 1) {
                x = 0;
                for (auto b : base)
                    if (rnd(0, 1)) x ^= b;
            } else x = (1LL << 59) | rnd(0, LIM - (1LL << 59));
            if (x >= 1 && x <= LIM) a.push_back(x);
        }
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 12);
    long long hi = seed % 2 ? 63 : LIM;
    for (int i = 0; i < n; ++i) a.push_back(rnd(1, hi));
    print(a);
    return 0;
}
