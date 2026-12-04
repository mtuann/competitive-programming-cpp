// Test generator for Incremental Scoring: problem A's input (D, c, s), then a schedule t_1..t_D (1..26), then M and
// M queries "d q" with q different from the type held on day d at that moment (queries are not reverted).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1 <= D <= 8, 1 <= M <= 10; one seed in three uses only types 1..3 and tiny values (c <= 3, s <= 20), so
//          types appear and disappear often
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    D = 365, M = 1e5, the official distribution; shape by seed % 2: 0 random days; 1 every query hits one
//          of the first and last 3 days (the gaps next to the sentinels 0 and D + 1)
// Edge cases:
//   1. the official sample
//   2. D = 1, the only day changes type 6 times (each query empties one type and fills another)
//   3. D = 3, schedule 1 2 3: day 2 becomes 1, then 3, then 2 again (merging gaps, splitting gaps)
//   4. D = 10, every query hits day 1 or day 10 (the gaps next to the sentinels)
//   5. D = 365, c = 0: only s changes
//   6. D = 365, s = 0, c = 100, schedule all type 1: the first queries create new types
//   7. D = 365, the same day changed back and forth 20 times (the score returns to its start)
//   8. D = 2, c = 100, 6 queries
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

const int K = 26;
int D;
vector<long long> c;
vector<vector<long long>> s;
vector<int> t;

void values(long long clo, long long chi, long long slo, long long shi) {
    c.assign(K, 0);
    s.assign(D, vector<long long>(K));
    for (auto& x : c) x = rnd(clo, chi);
    for (auto& row : s)
        for (auto& x : row) x = rnd(slo, shi);
}
void head() {
    printf("%d\n", D);
    for (int i = 0; i < K; ++i) printf("%lld%c", c[i], i + 1 < K ? ' ' : '\n');
    for (auto& row : s)
        for (int i = 0; i < K; ++i) printf("%lld%c", row[i], i + 1 < K ? ' ' : '\n');
    for (int d = 1; d <= D; ++d) printf("%d\n", t[d]);
}
// A query on day d to a type in 1..types other than the current one (types >= 2).
void query(int d, int types) {
    int q = (int)rnd(1, types - 1);
    if (q >= t[d]) ++q;
    t[d] = q;
    printf("%d %d\n", d, q);
}
void random_schedule(int types) {
    t.assign(D + 1, 0);
    for (int d = 1; d <= D; ++d) t[d] = (int)rnd(1, types);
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
                    "19855 17918 7990 10572 4333 438 9140 9104 12622 4985 12319 4028 19922 12132 16259 17476 2976 547 19195 19830 16285 4806 4471 9457 2864 2192\n"
                    "1\n17\n13\n14\n13\n5\n1 7\n4 11\n3 4\n5 24\n4 19\n");
                return 0;
            case 2:
                D = 1, values(0, 100, 0, 20000), random_schedule(K), head();
                printf("6\n");
                for (int k = 0; k < 6; ++k) query(1, K);
                return 0;
            case 3:
                D = 3, values(0, 100, 0, 20000), t = {0, 1, 2, 3}, head();
                printf("3\n2 1\n2 3\n2 2\n");
                return 0;
            case 4:
                D = 10, values(0, 100, 0, 20000), random_schedule(4), head();
                printf("12\n");
                for (int k = 0; k < 12; ++k) query(k % 2 ? 1 : D, 4);
                return 0;
            case 5:
                D = 365, values(0, 0, 0, 20000), random_schedule(K), head();
                printf("20\n");
                for (int k = 0; k < 20; ++k) query((int)rnd(1, D), K);
                return 0;
            case 6:
                D = 365, values(100, 100, 0, 0), t.assign(D + 1, 1), head();
                printf("20\n");
                for (int k = 0; k < 20; ++k) query((int)rnd(1, D), K);
                return 0;
            case 7: {
                D = 365, values(0, 100, 0, 20000), random_schedule(K), head();
                int d = (int)rnd(1, D), a = t[d], b = a % K + 1;
                printf("20\n");
                for (int k = 0; k < 20; ++k) printf("%d %d\n", d, k % 2 ? a : b);
                return 0;
            }
            case 8:
                D = 2, values(100, 100, 0, 20000), random_schedule(K), head();
                printf("6\n");
                for (int k = 0; k < 6; ++k) query((int)rnd(1, D), K);
                return 0;
            default: return 3;
        }
    }
    if (mode == "max") {
        D = 365, values(0, 100, 0, 20000), random_schedule(K), head();
        const int M = 100000;
        printf("%d\n", M);
        for (int k = 0; k < M; ++k) {
            int d = seed % 2 ? (int)(rnd(0, 5) < 3 ? rnd(1, 3) : rnd(D - 2, D)) : (int)rnd(1, D);
            query(d, K);
        }
        return 0;
    }
    D = (int)rnd(1, 8);
    int M = (int)rnd(1, 10), types = seed % 3 == 0 ? 3 : K;
    if (seed % 3 == 0) values(0, 3, 0, 20);
    else values(0, 100, 0, 20000);
    random_schedule(types), head();
    printf("%d\n", M);
    for (int k = 0; k < M; ++k) query((int)rnd(1, D), types);
}
