// Test generator for Codeforces 1510I Is It Rated? (interactive): 1 <= n <= 1000, 1 <= m <= 10000.
// Prints a test file for isitrated.interactor.cpp: "n m", then m lines "<n characters 0/1> <outcome>".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, m <= 60, random predictions (checks the protocol; 100 mistakes of slack cover m <= 100)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, m = 10000; shape by seed % 4: 0 one expert with 10% errors among coin flippers; 1 every expert
//          a coin flipper (b near 4800); 2 the best expert changes every 1000 wagers; 3 the outcome is always the
//          opposite of the plain majority, and one expert has 30% errors
// Edge cases:
//   1. the official sample
//   2. n = 1, m = 1
//   3. n = 1, m = 10000, the only expert is always right (b = 0: at most 100 mistakes)
//   4. n = 1000, m = 10000, one perfect expert hidden among coin flippers (b = 0)
//   5. n = 2, m = 10000, two experts that always disagree, random outcomes (b near m / 2)
//   6. n = 1000, m = 10000, all experts identical
//   7. n = 1000, m = 10000, 999 experts copy one leader with 40% errors, one independent expert with 30% errors
//   8. n = 1000, m = 10000, the outcome is always 1, everyone says 0 except expert 777, wrong 1% of the time
//   9. n = 1000, m = 10000, expert i errs with probability i / 2000 (a smooth range of quality)
//  10. n = 1000, m = 10000, expert 0 is perfect on the first half, expert 1 on the second, coin flips
//      otherwise (b near 2500: the best expert changes in the middle)
//  11. n = 2, m = 10000, against EVERY deterministic weighted majority (any eta, ties to 0 or to expert 0): the
//      experts always disagree; when their counts are equal the string is "01" and the outcome 1, otherwise the
//      outcome is the opposite of the leader's vote. A deterministic rule errs every wager while b = 5000, so it makes
//      10000 > 1.3 * 5000 + 100 mistakes; the randomized rule with eta = 0.3 expects about 5370
//  12. the same with outcome 0 on ties (defeats ties to 1 or to expert 1)
//  13. n = 1000, m = 10000, everyone is wrong on the first 6000 wagers, then the outcome is 1 and expert 0 says 1
//      (b = 6000): weights e^{-eta * mistakes} without the shift by the best count underflow to 0 here
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }
bool chance(double p) { return (double)(rng() >> 11) / 9007199254740992.0 < p; }

int n, m;
vector<string> S;
vector<int> O;
void init(int n_, int m_) { n = n_, m = m_, S.assign(m, string(n, '0')), O.assign(m, 0); }
void print() {
    printf("%d %d\n", n, m);
    for (int t = 0; t < m; ++t) printf("%s %d\n", S[t].c_str(), O[t]);
}
// expert i says the outcome with probability 1 - err(i, t), otherwise the opposite
template <class F> void fill_with(F err) {
    for (int t = 0; t < m; ++t)
        for (int i = 0; i < n; ++i) S[t][i] = char('0' + (chance(err(i, t)) ? 1 - O[t] : O[t]));
}
void random_outcomes() { for (int& x : O) x = rnd(0, 1); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: printf("3 4\n000 1\n100 1\n001 0\n111 1\n"); return 0;
            case 2: init(1, 1); O[0] = 1; S[0] = "0"; break;
            case 3: init(1, 10000); random_outcomes(); fill_with([](int, int) { return 0.0; }); break;
            case 4: {
                init(1000, 10000); random_outcomes();
                int star = rnd(0, n - 1);
                fill_with([&](int i, int) { return i == star ? 0.0 : 0.5; });
                break;
            }
            case 5:
                init(2, 10000); random_outcomes();
                for (int t = 0; t < m; ++t) S[t] = rnd(0, 1) ? "01" : "10";
                break;
            case 6: {
                init(1000, 10000); random_outcomes();
                for (int t = 0; t < m; ++t) S[t] = string(n, char('0' + (chance(0.2) ? 1 - O[t] : O[t])));
                break;
            }
            case 7: {
                init(1000, 10000); random_outcomes();
                for (int t = 0; t < m; ++t) {
                    char lead = char('0' + (chance(0.4) ? 1 - O[t] : O[t]));
                    S[t] = string(n, lead);
                    S[t][n - 1] = char('0' + (chance(0.3) ? 1 - O[t] : O[t]));
                }
                break;
            }
            case 8:
                init(1000, 10000);
                for (int t = 0; t < m; ++t) O[t] = 1, S[t][777] = chance(0.01) ? '0' : '1';
                break;
            case 9: init(1000, 10000); random_outcomes(); fill_with([](int i, int) { return i / 2000.0; }); break;
            case 10:
                init(1000, 10000); random_outcomes();
                fill_with([&](int i, int t) { return (i == 0 && t < m / 2) || (i == 1 && t >= m / 2) ? 0.0 : 0.5; });
                break;
            case 11:
            case 12: {
                init(2, 10000);
                int d = 0;  // mistakes of expert 1 minus mistakes of expert 0
                for (int t = 0; t < m; ++t) {
                    if (d == 0) S[t] = "01", O[t] = seed == 11 ? 1 : 0;
                    else {
                        int leader = d > 0 ? 0 : 1, vote = rnd(0, 1);
                        S[t][leader] = char('0' + vote), S[t][1 - leader] = char('0' + 1 - vote), O[t] = 1 - vote;
                    }
                    d += (S[t][1] - '0' != O[t]) - (S[t][0] - '0' != O[t]);
                }
                break;
            }
            case 13:
                init(1000, 10000);
                for (int t = 0; t < m; ++t) {
                    if (t < 6000) {
                        O[t] = rnd(0, 1);
                        S[t] = string(n, char('0' + 1 - O[t]));
                    } else O[t] = 1, S[t][0] = '1';
                }
                break;
            default: return 3;
        }
        print();
        return 0;
    }
    if (mode == "max") {
        init(1000, 10000);
        int shape = (int)(seed % 4);
        random_outcomes();
        if (shape == 0) fill_with([](int i, int) { return i == 0 ? 0.1 : 0.5; });
        else if (shape == 1) fill_with([](int, int) { return 0.5; });
        else if (shape == 2) fill_with([](int i, int t) { return i == t / 1000 ? 0.0 : 0.5; });
        else {
            for (int t = 0; t < m; ++t) {
                int ones = 0;
                for (int i = 0; i < n; ++i) S[t][i] = char('0' + rnd(0, 1)), ones += S[t][i] == '1';
                O[t] = ones * 2 > n ? 0 : 1;
                S[t][0] = char('0' + (chance(0.3) ? 1 - O[t] : O[t]));
            }
        }
        print();
        return 0;
    }
    init(rnd(1, 10), rnd(1, 60));
    random_outcomes();
    fill_with([](int, int) { return 0.3; });
    print();
    return 0;
}
