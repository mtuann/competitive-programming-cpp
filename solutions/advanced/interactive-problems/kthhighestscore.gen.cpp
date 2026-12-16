// Test generator for CSES 3305 K-th Highest Score (interactive): prints a test for
// kthhighestscore.interactor.cpp: "n k", the n Finnish scores, the n Swedish scores (2n distinct, 1..10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..6, k 1..2n, scores from 1..4n (often close together) or 1..10^9
//   edge   edge case number <seed>; exit code 3 after the last one:
//          1. the statement's example (n = 3, k = 1, F 9 4 3, S 8 6 1)  2. n = 1, k = 1  3. n = 1, k = 2
//          4. n = 10^5, every Finnish score above every Swedish one, k = n  5. the same, k = n + 1
//          6. n = 10^5, every Swedish score above every Finnish one, k = 2n
//          7. n = 10^5, scores interleaved (F odd, S even), k = 1  8. the same, k = 10^5 + 1
//          9. n = 10^5, random, k = 2n  10. n = 10^5, k = n, scores up to 10^9
//   max    n = 10^5, k random in 1..2n, random distinct scores in 1..10^9
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int k, const vector<long long> &f, const vector<long long> &s) {
    printf("%d %d\n", (int)f.size(), k);
    for (size_t i = 0; i < f.size(); ++i) printf("%lld%c", f[i], i + 1 == f.size() ? '\n' : ' ');
    for (size_t i = 0; i < s.size(); ++i) printf("%lld%c", s[i], i + 1 == s.size() ? '\n' : ' ');
}
// 2n distinct scores from 1..maxv, split at random between the two countries
void random_test(int n, int k, long long maxv) {
    set<long long> used;
    while ((int)used.size() < 2 * n) used.insert(rnd(1, maxv));
    vector<long long> all(used.begin(), used.end());
    shuffle(all.begin(), all.end(), rng);
    print(k, vector<long long>(all.begin(), all.begin() + n), vector<long long>(all.begin() + n, all.end()));
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const int N = 100000;
    if (mode == "edge") {
        vector<long long> f(N), s(N);
        switch (seed) {
            case 1: print(1, {9, 4, 3}, {8, 6, 1}); return 0;
            case 2: print(1, {5}, {7}); return 0;
            case 3: print(2, {5}, {7}); return 0;
            case 4: case 5:
                for (int i = 0; i < N; ++i) f[i] = N + 1 + i, s[i] = 1 + i;
                print(seed == 4 ? N : N + 1, f, s);
                return 0;
            case 6:
                for (int i = 0; i < N; ++i) f[i] = 1 + i, s[i] = N + 1 + i;
                print(2 * N, f, s);
                return 0;
            case 7: case 8:
                for (int i = 0; i < N; ++i) f[i] = 2 * i + 1, s[i] = 2 * i + 2;
                print(seed == 7 ? 1 : N + 1, f, s);
                return 0;
            case 9: random_test(N, 2 * N, 1000000000); return 0;
            case 10: random_test(N, N, 1000000000); return 0;
            default: return 3;
        }
    }
    if (mode == "max") {
        random_test(N, (int)rnd(1, 2 * N), 1000000000);
        return 0;
    }
    int n = (int)rnd(1, 6);
    random_test(n, (int)rnd(1, 2 * n), rnd(0, 1) ? 4 * n : 1000000000);
    return 0;
}
