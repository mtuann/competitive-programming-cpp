// Stress test: count_domino_tilings (cell-by-cell broken profile) against independent counts:
// backtracking on small boards, Kasteleyn's product formula (exact up to about 1e13), Fibonacci for 2 x m,
// the 3 x m recurrence, symmetry under transposition, and the page's numbers.
#define main template_demo_main
#include "broken-profile-domino-tiling.cpp"
#undef main

#include <cassert>
#include <cmath>

// Exact count by backtracking: first empty cell in row-major order, domino to the right or downwards.
long long brute(int n, int m) {
    vector<vector<bool>> used(n, vector<bool>(m, false));
    auto go = [&](auto &&self, int k) -> long long {
        while (k < n * m && used[k / m][k % m]) ++k;
        if (k == n * m) return 1;
        int r = k / m, c = k % m;
        long long t = 0;
        if (c + 1 < m && !used[r][c + 1]) {
            used[r][c] = used[r][c + 1] = true;
            t += self(self, k + 1);
            used[r][c] = used[r][c + 1] = false;
        }
        if (r + 1 < n) {
            used[r][c] = used[r + 1][c] = true;
            t += self(self, k + 1);
            used[r][c] = used[r + 1][c] = false;
        }
        return t;
    };
    return go(go, 0);
}

// Kasteleyn (1961) / Temperley-Fisher: product over j <= ceil(n/2), k <= ceil(m/2) of
// 4 cos^2(pi j / (n+1)) + 4 cos^2(pi k / (m+1)).
long double kasteleyn(int n, int m) {
    const long double PI = acosl(-1.0L);
    long double p = 1;
    for (int j = 1; j <= (n + 1) / 2; ++j)
        for (int k = 1; k <= (m + 1) / 2; ++k) {
            long double a = cosl(PI * j / (n + 1)), b = cosl(PI * k / (m + 1));
            p *= 4 * a * a + 4 * b * b;
        }
    return p;
}

int main() {
    const long long M = MOD;
    // Page numbers.
    assert(count_domino_tilings(4, 7) == 781 && count_domino_tilings(7, 4) == 781);
    assert(count_domino_tilings(3, 4) == 11 && count_domino_tilings(2, 3) == 3);
    assert(count_domino_tilings(1, 1) == 0 && count_domino_tilings(1, 2) == 1 && count_domino_tilings(1, 7) == 0);
    assert(count_domino_tilings(3, 3) == 0 && count_domino_tilings(8, 8) == 12988816);
    assert(count_domino_tilings(10, 10) == (int)(258584046368LL % M));  // 584044562: needs the modulo
    assert(count_domino_tilings(10, 1000) == 789797918);
    // Backtracking on every board with n * m <= 36.
    for (int n = 1; n <= 9; ++n)
        for (int m = 1; m <= 9; ++m)
            if (n * m <= 36) assert(count_domino_tilings(n, m) == brute(n, m) % M);
    // Kasteleyn's formula where the exact count stays below 1e13 (long double is exact enough there).
    for (int n = 1; n <= 10; ++n)
        for (int m = n; m <= 40; ++m) {
            long double k = kasteleyn(n, m);
            if (k > 1e13L) break;
            long long exact = (n * m) % 2 ? 0 : llroundl(k);
            assert(count_domino_tilings(n, m) == exact % M);
            assert(count_domino_tilings(m, n) == exact % M);
        }
    // 2 x m: Fibonacci, f(1) = 1, f(2) = 2, f(m) = f(m-1) + f(m-2), up to m = 1000.
    {
        long long a = 1, b = 2;
        assert(count_domino_tilings(2, 1) == 1 && count_domino_tilings(2, 2) == 2);
        for (int m = 3; m <= 1000; ++m) {
            long long c = (a + b) % M;
            a = b, b = c;
            if (m % 97 == 0 || m == 1000) assert(count_domino_tilings(2, m) == c);
        }
    }
    // 3 x m: 0 for odd m; a(0) = 1, a(2) = 3, a(m) = 4 a(m-2) - a(m-4).
    {
        long long prev = 1, cur = 3;
        for (int m = 4; m <= 200; m += 2) {
            long long nx = ((4 * cur - prev) % M + M) % M;
            prev = cur, cur = nx;
            assert(count_domino_tilings(3, m) == cur && count_domino_tilings(3, m - 1) == 0);
        }
    }
    // Transposition: the same count either way.
    for (int n = 1; n <= 10; ++n)
        for (int m = 1; m <= 12; ++m) assert(count_domino_tilings(n, m) == count_domino_tilings(m, n));
    cout << "broken-profile-domino-tiling: all tests passed\n";
    return 0;
}
