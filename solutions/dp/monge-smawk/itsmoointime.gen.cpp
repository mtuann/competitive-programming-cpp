// Test generator for USACO 1453 It's Mooin' Time: 1 <= L <= min(N, 3), 1 <= N <= 3 * 10^5, a string of M and O,
// 1 <= c_i <= 10^8. Prints "L N", the string, the costs.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N = 1..12, L = 1..min(N, 3), costs 1..20 or 1..3 (ties), mostly-O, mostly-M or random strings
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 3 * 10^5, L = seed % 3 + 1; string shape by (seed / 3) % 3: 0 random, 1 all O, 2 alternating
//          MO; costs random 1..10^8 (all 10^8 when seed % 2 == 0 and the shape is "all O": the largest answers)
// Edge cases:
//   1-4. the four official samples (L = 1, 3, 2, 3)
//   5. N = 1, L = 1, "O": one answer, c_1
//   6. N = 3, L = 3, already "MOO": answer 0
//   7. N = 5, L = 2, "MMMMM": every O must be made
//   8. N = 7, L = 3, "OMOOMOO": the moos sit one off the left boundary (forbidden-start states)
//   9. N = 2, L = 2, "OO" with equal costs (one moo, one start)
//  10. N = 6, L = 3, "OOOOOO" with the cheapest window crossing the middle (crossing merge)
//  11. N = 9, L = 2, alternating "MOMOMOMOM" (the last M is useless) with costs 10^8
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int L, const string &s, const vector<long long> &c) {
    cout << L << ' ' << s.size() << '\n' << s << '\n';
    for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 < c.size() ? ' ' : '\n');
}

bool edge(int k) {
    const string S20 = "OOOMOMOOOMOOOMMMOMOO";
    const vector<long long> C20 = {44743602, 39649528, 94028117, 50811780, 97338107, 30426846, 94909807,
                                   22669835, 78498782, 18004278, 16633124, 24711234, 90542888, 88490759,
                                   12851185, 74589289, 54413775, 21184626, 97688928, 10497142};
    switch (k) {
        case 1: print(1, "MOOO", {10, 20, 30, 40}); return true;
        case 2: print(3, "OOOO", {50, 40, 30, 20}); return true;
        case 3: print(2, S20, C20); return true;
        case 4: print(3, S20, C20); return true;
        case 5: print(1, "O", {7}); return true;
        case 6: print(3, "MOO", {5, 5, 5}); return true;
        case 7: print(2, "MMMMM", {3, 1, 4, 1, 5}); return true;
        case 8: print(3, "OMOOMOO", {9, 9, 9, 9, 9, 9, 9}); return true;
        case 9: print(2, "OO", {1, 1}); return true;
        case 10: print(3, "OOOOOO", {50, 50, 1, 50, 50, 50}); return true;
        case 11: print(2, "MOMOMOMOM", vector<long long>(9, 100000000)); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 300000;
        int L = (int)(seed % 3) + 1, shape = (int)(seed / 3 % 3);
        string s(N, 'O');
        vector<long long> c(N);
        for (int i = 0; i < N; ++i) {
            if (shape == 0) s[i] = rnd(0, 1) ? 'M' : 'O';
            else if (shape == 2) s[i] = i % 2 ? 'O' : 'M';
            c[i] = (shape == 1 && seed % 2 == 0) ? 100000000 : rnd(1, 100000000);
        }
        print(L, s, c);
        return 0;
    }
    int N = (int)rnd(1, 12), L = (int)rnd(1, min(N, 3));
    int shape = (int)rnd(0, 2);
    long long hi = rnd(0, 1) ? 20 : 3;
    string s(N, 'O');
    vector<long long> c(N);
    for (int i = 0; i < N; ++i) {
        int pM = shape == 0 ? 20 : shape == 1 ? 80 : 50;
        s[i] = rnd(1, 100) <= pM ? 'M' : 'O';
        c[i] = rnd(1, hi);
    }
    print(L, s, c);
    return 0;
}
