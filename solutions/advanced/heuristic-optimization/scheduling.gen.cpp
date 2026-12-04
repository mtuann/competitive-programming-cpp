// Test generator for AtCoder Contest Scheduling: D days (365 on the judge), 26 types, 0 <= c_i <= 100,
// 0 <= s_{d,i} <= 20000. Prints D, the 26 values c_i, then D lines of 26 values s_{d,i}.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1 <= D <= 8; one seed in three uses tiny values (c <= 3, s <= 20: many ties), the rest the official ranges
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    D = 365; shape by seed % 3: 0 the official distribution (uniform c and s); 1 heavy penalties (c in 80..100);
//          2 light penalties (c in 0..10, so the satisfaction is mostly s)
// Edge cases:
//   1. the official sample (D = 5)
//   2. D = 1, random values
//   3. D = 1, everything 0 (every schedule scores 0)
//   4. D = 3, c = 0 and every s equal (every schedule ties)
//   5. D = 40, c = 0: the best type of each day is optimal, and the greedy finds it
//   6. D = 26, s = 0, c = 100: only the penalty counts (holding each type once is best)
//   7. D = 365, s = 0, c = 100: the most negative satisfaction (10^6 + S < 0, contest score 0)
//   8. D = 60, one type with c = 100, the others c = 0, random s
//   9. D = 365, s = 20000 everywhere, random c
//  10. D = 365, the official distribution (as on the judge)
//  11. D = 2, c = 100, random s
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

const int K = 26;

void print(const vector<long long>& c, const vector<vector<long long>>& s) {
    printf("%d\n", (int)s.size());
    for (int i = 0; i < K; ++i) printf("%lld%c", c[i], i + 1 < K ? ' ' : '\n');
    for (auto& row : s)
        for (int i = 0; i < K; ++i) printf("%lld%c", row[i], i + 1 < K ? ' ' : '\n');
}
void random_case(int D, long long clo, long long chi, long long slo, long long shi) {
    vector<long long> c(K);
    vector<vector<long long>> s(D, vector<long long>(K));
    for (auto& x : c) x = rnd(clo, chi);
    for (auto& row : s)
        for (auto& x : row) x = rnd(slo, shi);
    print(c, s);
}
void constant_case(int D, long long cv, long long sv) {
    print(vector<long long>(K, cv), vector<vector<long long>>(D, vector<long long>(K, sv)));
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1:
                printf(
                    "5\n86 90 69 51 2 96 71 47 88 34 45 46 89 34 31 38 97 84 41 80 14 4 50 83 7 82\n"
                    "19771 12979 18912 10432 10544 12928 13403 3047 10527 9740 8100 92 2856 14730 1396 15905 6534 4650 11469 3628 8433 2994 10899 16396 18355 11424\n"
                    "6674 17707 13855 16407 12232 2886 11908 1705 5000 1537 10440 10711 4917 10770 17272 15364 19277 18094 3929 3705 7169 6159 18683 15410 9092 4570\n"
                    "6878 4239 19925 1799 375 9563 3445 5658 19857 11401 6997 6498 19933 3848 2426 2146 19745 16880 17773 18359 3921 14172 16730 11157 5439 256\n"
                    "8633 15862 15303 10749 18499 7792 10317 5901 9395 11433 3514 3959 5202 19850 19469 9790 5653 784 18500 10552 17975 16615 7852 197 8471 7452\n"
                    "19855 17918 7990 10572 4333 438 9140 9104 12622 4985 12319 4028 19922 12132 16259 17476 2976 547 19195 19830 16285 4806 4471 9457 2864 2192\n");
                return 0;
            case 2: random_case(1, 0, 100, 0, 20000); return 0;
            case 3: constant_case(1, 0, 0); return 0;
            case 4: constant_case(3, 0, 777); return 0;
            case 5: random_case(40, 0, 0, 0, 20000); return 0;
            case 6: constant_case(26, 100, 0); return 0;
            case 7: constant_case(365, 100, 0); return 0;
            case 8: {
                vector<long long> c(K, 0);
                c[rnd(0, K - 1)] = 100;
                vector<vector<long long>> s(60, vector<long long>(K));
                for (auto& row : s)
                    for (auto& x : row) x = rnd(0, 20000);
                print(c, s);
                return 0;
            }
            case 9: {
                vector<long long> c(K);
                for (auto& x : c) x = rnd(0, 100);
                print(c, vector<vector<long long>>(365, vector<long long>(K, 20000)));
                return 0;
            }
            case 10: random_case(365, 0, 100, 0, 20000); return 0;
            case 11: random_case(2, 100, 100, 0, 20000); return 0;
            default: return 3;
        }
    }
    if (mode == "max") {
        if (seed % 3 == 0) random_case(365, 0, 100, 0, 20000);
        else if (seed % 3 == 1) random_case(365, 80, 100, 0, 20000);
        else random_case(365, 0, 10, 0, 20000);
        return 0;
    }
    int D = (int)rnd(1, 8);
    if (seed % 3 == 0) random_case(D, 0, 3, 0, 20);
    else random_case(D, 0, 100, 0, 20000);
}
