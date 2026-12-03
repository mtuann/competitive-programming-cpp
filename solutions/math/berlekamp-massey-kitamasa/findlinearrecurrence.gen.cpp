// Test generator for Library Checker Find Linear Recurrence (0 <= N <= 10^4, 0 <= a_i < 998244353).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then a_0 .. a_{N-1}.
//   small  N <= 10: random values in {0,1}, {0,1,2} or the full range, or a planted recurrence of order <= 3
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 10^4, shape by seed % 6 (see the end of main)
// Edge cases:
//   1. sample 1: 3 4 6 10 18 34 (d = 2, c = 3, -2)
//   2. sample 2: 3 4 6 10 18 36 (d = 4: one changed term doubles the order)
//   3. N = 0 (d = 0, the second output line is empty)
//   4. sample 4: 0 0 0 0 1 (zeros, then a nonzero term: d = N)
//   5. N = 1, a = 0 (d = 0)
//   6. N = 1, a = 5 (d = 1, any c_1)
//   7. eight zeros (d = 0)
//   8. 7 0 0 0 0 (d = 1 with c_1 = 0: a zero coefficient still counts)
//   9. six copies of MOD - 1 (largest values; d = 1, c_1 = 1)
//  10. the page's worked example 0 1 1 1 2 3 4 6 (d = 3, c = 1 0 1)
//  11. 40 powers of 3 modulo MOD (values wrap; d = 1)
//  12. 1, MOD-1, 1, MOD-1, ... (a_i = -a_{i-1}; d = 1, c_1 = MOD - 1)
//  13. 0 1 1 (d = 2 = N - 1: 2d > N, the recurrence is not unique)
//  14. 1 2 3 4 4 3 (the "fix without growing" branch at the end; d = 3)
//  15. 12 random values in the full range (d = 6)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

static constexpr long long MOD = 998244353;

static void print(const vector<long long>& a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 == a.size() ? "" : " ");
    cout << '\n';
}

// N terms of a random recurrence of order L (random c and start values in [0, range)).
static vector<long long> planted(mt19937_64& rng, int n, int L, long long range) {
    vector<long long> c(L + 1), a;
    for (int j = 1; j <= L; ++j) c[j] = static_cast<long long>(rng() % range);
    for (int i = 0; i < n; ++i) {
        if (i < L) { a.push_back(static_cast<long long>(rng() % range)); continue; }
        long long s = 0;
        for (int j = 1; j <= L; ++j) s = (s + c[j] * a[i - j]) % MOD;
        a.push_back(s);
    }
    return a;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    if (mode == "edge") {
        vector<long long> a;
        switch (seed) {
            case 1: a = {3, 4, 6, 10, 18, 34}; break;
            case 2: a = {3, 4, 6, 10, 18, 36}; break;
            case 3: break;
            case 4: a = {0, 0, 0, 0, 1}; break;
            case 5: a = {0}; break;
            case 6: a = {5}; break;
            case 7: a.assign(8, 0); break;
            case 8: a = {7, 0, 0, 0, 0}; break;
            case 9: a.assign(6, MOD - 1); break;
            case 10: a = {0, 1, 1, 1, 2, 3, 4, 6}; break;
            case 11: { long long p = 1; for (int i = 0; i < 40; ++i, p = p * 3 % MOD) a.push_back(p); break; }
            case 12: for (int i = 0; i < 10; ++i) a.push_back(i % 2 ? MOD - 1 : 1); break;
            case 13: a = {0, 1, 1}; break;
            case 14: a = {1, 2, 3, 4, 4, 3}; break;
            case 15: for (int i = 0; i < 12; ++i) a.push_back(static_cast<long long>(rng() % MOD)); break;
            default: return 3;
        }
        print(a);
        return 0;
    }
    if (mode == "max") {
        const int N = 10000;
        vector<long long> a;
        switch (seed % 6) {
            case 0: for (int i = 0; i < N; ++i) a.push_back(static_cast<long long>(rng() % MOD)); break;  // d = 5000
            case 1: a = planted(rng, N, 100, MOD); break;                    // small order, long sequence
            case 2: a = planted(rng, N, N / 2, MOD); break;                  // order exactly N / 2
            case 3: a.assign(N, 0); a[N - 1] = 1 + static_cast<long long>(rng() % (MOD - 1)); break;  // d = N
            case 4: a = planted(rng, N / 2, 50, MOD); a.resize(N, 0); break;  // a recurrence, then zeros
            default: a = planted(rng, N, 2000, 2); break;                    // 0/1 values
        }
        print(a);
        return 0;
    }
    int n = static_cast<int>(rng() % 11);
    int kind = static_cast<int>(rng() % 4);
    vector<long long> a;
    if (kind == 3) {
        a = planted(rng, n, 1 + static_cast<int>(rng() % 3), 3);
    } else {
        long long range = kind == 0 ? 2 : kind == 1 ? 3 : MOD;
        for (int i = 0; i < n; ++i) a.push_back(static_cast<long long>(rng() % range));
    }
    print(a);
    return 0;
}
