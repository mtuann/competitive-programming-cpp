// Test generator for ABC314 E Roulettes (1 <= N, M <= 100, 1 <= C_i <= 10^4, 1 <= P_i <= 100, 0 <= S <= M,
// every wheel has a positive outcome). Prints "N M" and the lines "C_i P_i S_i1 .. S_iP".
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  N <= 4, M <= 10, P <= 6, C <= 20, about a third of the outcomes 0 (self-loops)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 100, P = 100; shape by seed % 3: 0 random outcomes, 1 mostly zeros (self-loop up to 99/100),
//          2 C = 10^4 and outcomes in {0, 1} (the largest answers, up to 10^8)
// Edge cases:
//   1. N = M = 1, one wheel "1 1 1": one play, 1
//   2. official sample 2: a wheel that pays 100 with probability 1/6 against a cheap slow one, 60
//   3. one wheel, 99 zeros and one M (self-loop 99/100), C = 10^4: 10^6
//   4. one wheel, 99 zeros and one 1, M = 100, C = 10^4: the largest answer, 10^8
//   5. outcomes larger than the points still missing (capped at M): "3 2 5 5" with M = 5, one play, 3
//   6. the page example: the best wheel changes with the state, A B A A for x = 0..3 (M = 4, A = "1 2 1 2",
//      B = "1 2 0 3"); 11/4 = 2.75 against 23/8 for always A and 4 for always B
//   7. anti-greedy: the cheapest wheel per play is the worst (C = 1 gains 1 point with probability 1/10,
//      C = 5 gains M at once), M = 10, 5
//   8. official sample 1, 215.913355350494384765625
//   9. official sample 3 (N = 20, M = 90), 45037.072314895291126319493887599716
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void wheel(int m, int c, int p, int zeroPercent, int maxS) {
    vector<int> s(p);
    bool positive = false;
    for (int& v : s) {
        v = (int)rnd(1, 100) <= zeroPercent ? 0 : (int)rnd(1, maxS);
        positive |= v > 0;
    }
    if (!positive) s[rnd(0, p - 1)] = (int)rnd(1, maxS);
    cout << c << ' ' << p;
    for (int v : s) cout << ' ' << v;
    cout << '\n';
    (void)m;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: cout << "1 1\n1 1 1\n"; break;
            case 2: cout << "2 100\n1 2 1 2\n10 6 0 0 0 0 0 100\n"; break;
            case 3:
            case 4: {
                cout << "1 100\n10000 100";
                for (int j = 0; j < 99; ++j) cout << " 0";
                cout << (seed == 3 ? " 100\n" : " 1\n");
                break;
            }
            case 5: cout << "1 5\n3 2 5 5\n"; break;
            case 6: cout << "2 4\n1 2 1 2\n1 2 0 3\n"; break;
            case 7: cout << "2 10\n1 10 0 0 0 0 0 0 0 0 0 1\n5 1 10\n"; break;
            case 8: cout << "3 14\n100 2 5 9\n50 4 1 2 4 8\n70 5 2 4 2 8 8\n"; break;
            case 9:
                cout << "20 90\n3252 9 0 4 2 7 3 2 3 2 4\n2147 1 1\n4033 8 0 4 1 7 5 2 5 0\n3795 6 6 6 2 3 2 2\n"
                        "3941 7 2 4 4 7 2 0 5\n2815 6 2 1 0 5 2 2\n3020 2 3 6\n3858 9 4 2 7 3 0 4 4 6 5\n"
                        "4533 10 3 6 4 0 6 4 4 2 7 7\n4198 8 6 7 0 6 3 6 5 6\n3739 8 2 7 1 5 1 4 4 7\n"
                        "2465 4 1 4 0 1\n4418 9 7 6 2 4 6 1 5 0 7\n5450 12 0 4 4 7 7 4 4 5 4 5 3 7\n"
                        "4196 9 1 6 5 5 7 2 3 6 3\n4776 9 2 2 7 3 6 6 1 6 6\n2286 3 3 5 6\n3152 3 4 1 5\n"
                        "3509 7 0 6 7 0 1 0 3\n2913 6 0 1 5 0 5 6\n";
                break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        cout << 100 << ' ' << 100 << '\n';
        for (int i = 0; i < 100; ++i) {
            if (shape == 0) wheel(100, (int)rnd(1, 10000), 100, (int)rnd(0, 50), 100);
            else if (shape == 1) wheel(100, (int)rnd(1, 10000), 100, 99, 100);
            else wheel(100, 10000, 100, (int)rnd(90, 99), 1);
        }
        return 0;
    }
    int n = (int)rnd(1, 4), m = (int)rnd(1, 10);
    cout << n << ' ' << m << '\n';
    for (int i = 0; i < n; ++i) wheel(m, (int)rnd(1, 20), (int)rnd(1, 6), 33, m);
    return 0;
}
