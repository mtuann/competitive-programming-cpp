// Test generator for CSES 3154 System of Linear Equations (1 <= n, m <= 500, 0 <= a, b < 10^9 + 7).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then n rows "a_1 .. a_m b".
//   small  n, m <= 6; entries 0..3 (many zeros and dependent rows) or anywhere in [0, P); half of the
//          inputs have a planted solution (b = A x0), some get one dependent row with a shifted b
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 500; shape by seed % 5: 0 random dense with a planted solution, 1 rank 250
//          (rows are combinations of 250 rows) and consistent, 2 the same with one b shifted (no
//          solution, found only at the end), 3 random A and b (invertible almost surely),
//          4 every entry P - 1 except a planted diagonal (largest products)
// Edge cases:
//   1. n = m = 1, 0 x = 0 (every x works; 0 is fine)
//   2. n = m = 1, 0 x = 5 (no solution)
//   3. n = m = 1, 5 x = 3
//   4. the official sample
//   5. column 0 is zero in every row (x_1 free): the pivot row must not advance
//   6. the first row starts with 0: the first pivot needs a swap
//   7. every coefficient and b equal to P - 1 (products near 10^18; int overflows)
//   8. more equations than unknowns, consistent (n = 5, m = 2)
//   9. two parallel equations x + y = 1, x + y = 2 (no solution)
//  10. row 1 = row 2 + row 3 except b, placed first: the contradiction appears only after elimination
//  11. more unknowns than equations (n = 2, m = 5)
//  12. all zero, b = 0 (3 x 3): every assignment works
//  13. all zero, last b = 1: no solution
//  14. a zero column in the middle (x_2 free) with a unique value for the others
//  15. upper triangular with a zero on the diagonal (rank 2 of 3, consistent): needs back elimination
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;
const long long P = 1000000007;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using Mat = vector<vector<long long>>;

void print(const Mat& a) {
    int n = a.size(), m = a[0].size() - 1;
    cout << n << ' ' << m << '\n';
    for (auto& r : a)
        for (int j = 0; j <= m; ++j) cout << r[j] << (j < m ? ' ' : '\n');
}
void plant(Mat& a, const vector<long long>& x) {
    int m = x.size();
    for (auto& r : a) {
        long long s = 0;
        for (int j = 0; j < m; ++j) s = (s + r[j] * x[j]) % P;
        r[m] = s;
    }
}
bool edge(int c) {
    switch (c) {
        case 1: print({{0, 0}}); return true;
        case 2: print({{0, 5}}); return true;
        case 3: print({{5, 3}}); return true;
        case 4: print({{2, 0, 1, 7}, {1, 2, 0, 0}, {1, 3, 1, 2}}); return true;
        case 5: print({{0, 1, 2, 5}, {0, 3, 4, 6}}); return true;
        case 6: print({{0, 3, 6, 5}, {2, 1, 4, 3}, {4, 5, 1, 4}}); return true;
        case 7: print({{P - 1, P - 1, P - 1, P - 1}, {P - 1, P - 1, P - 1, P - 1}, {P - 1, P - 1, P - 1, P - 1}}); return true;
        case 8: { Mat a = {{1, 2, 0}, {3, 4, 0}, {5, 6, 0}, {7, 8, 0}, {P - 1, 1, 0}}; plant(a, {123456789, P - 2}); print(a); return true; }
        case 9: print({{1, 1, 1}, {1, 1, 2}}); return true;
        case 10: print({{3, 5, 7, 10}, {1, 2, 3, 4}, {2, 3, 4, 5}}); return true;
        case 11: print({{1, 2, 3, 4, 5, 6}, {0, 0, 1, 1, 1, 7}}); return true;
        case 12: print({{0, 0, 0, 0}, {0, 0, 0, 0}, {0, 0, 0, 0}}); return true;
        case 13: print({{0, 0, 0, 0}, {0, 0, 0, 0}, {0, 0, 0, 1}}); return true;
        case 14: { Mat a = {{2, 0, 1, 0}, {1, 0, 1, 0}, {4, 0, 9, 0}}; plant(a, {6, 0, 8}); print(a); return true; }
        case 15: print({{1, 2, 3, 4}, {0, 0, 5, 10}, {0, 0, 0, 0}}); return true;
    }
    return false;
}
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 500, m = 500;
        int shape = seed % 5;
        Mat a(n, vector<long long>(m + 1));
        vector<long long> x(m);
        for (auto& v : x) v = rnd(0, P - 1);
        if (shape == 1 || shape == 2) {
            Mat base(250, vector<long long>(m));
            for (auto& r : base)
                for (auto& v : r) v = rnd(0, P - 1);
            for (int i = 0; i < n; ++i) {
                if (i < 250) { for (int j = 0; j < m; ++j) a[i][j] = base[i][j]; continue; }
                for (int k = 0; k < 250; ++k) {
                    long long f = rnd(0, P - 1);
                    for (int j = 0; j < m; ++j) a[i][j] = (a[i][j] + f * base[k][j]) % P;
                }
            }
            plant(a, x);
            if (shape == 2) a[n - 1][m] = (a[n - 1][m] + 1) % P;
        } else if (shape == 4) {
            for (int i = 0; i < n; ++i)
                for (int j = 0; j < m; ++j) a[i][j] = (i == j) ? rnd(0, P - 1) : P - 1;
            plant(a, x);
        } else {
            for (auto& r : a)
                for (int j = 0; j < m; ++j) r[j] = rnd(0, P - 1);
            if (shape == 0) plant(a, x);
            else for (auto& r : a) r[m] = rnd(0, P - 1);
        }
        print(a);
        return 0;
    }
    int n = rnd(1, 6), m = rnd(1, 6);
    bool tiny = rng() % 2;
    Mat a(n, vector<long long>(m + 1));
    for (auto& r : a)
        for (auto& v : r) v = tiny ? rnd(0, 3) : (rng() % 4 == 0 ? 0 : rnd(0, P - 1));
    if (rng() % 2) {
        vector<long long> x(m);
        for (auto& v : x) v = tiny ? rnd(0, 3) : rnd(0, P - 1);
        plant(a, x);
    }
    if (n >= 3 && rng() % 3 == 0) {
        for (int j = 0; j <= m; ++j) a[n - 1][j] = (a[0][j] + a[1][j]) % P;
        if (rng() % 2) a[n - 1][m] = (a[n - 1][m] + 1) % P;
    }
    print(a);
    return 0;
}
