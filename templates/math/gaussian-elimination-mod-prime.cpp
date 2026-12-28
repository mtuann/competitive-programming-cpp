// Template: Gauss-Jordan elimination modulo a prime (solve A x = b, any solution)
// Signal: n linear equations in m unknowns over Z_p (p prime); print one solution or report none;
// also gives the rank and which variables are free.
// Assumes: mod is prime and mod < 2^31 (a product of two entries fits in long long); every entry
// of the augmented matrix is already in [0, mod); rows 0..n-1, columns 0..m-1 (0-based), and
// column m holds the right-hand side b (the matrix is n x (m + 1), n, m >= 1).
// Exposes: pow_mod(a, e, mod), struct GaussResult {status, rank, x, where}, gauss_mod_prime(a, mod).
// Complexity: O(rank * n * m) multiply-mods, memory: the matrix. Fixed mod, tight limit: make it a constexpr (faster %).
// Main trap: a composite modulus (a nonzero pivot need not be invertible), and forgetting the
// "0 = nonzero" check before printing x.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/gaussian-elimination/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/gaussian-elimination/systemoflinearequations/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

long long pow_mod(long long a, long long e, long long mod) {
    long long result = 1 % mod;
    a %= mod;
    while (e > 0) {
        if (e & 1) result = result * a % mod;
        a = a * a % mod;
        e >>= 1;
    }
    return result;
}

struct GaussResult {
    int status;            // 0 = no solution, 1 = unique, 2 = many (mod^(m - rank) solutions)
    int rank;              // number of pivots
    vector<long long> x;   // one solution, free variables = 0 (empty when status == 0)
    vector<int> where;     // where[c] = row of the pivot of column c, or -1 (c is free)
};

GaussResult gauss_mod_prime(vector<vector<long long>> a, long long mod) {
    const int n = (int)a.size();
    const int m = (int)a[0].size() - 1;
    vector<int> where(m, -1);
    int row = 0;
    for (int col = 0; col < m && row < n; ++col) {
        int sel = row;
        while (sel < n && a[sel][col] == 0) ++sel;
        if (sel == n) continue;  // no pivot: column col is a free variable, row stays
        swap(a[sel], a[row]);
        long long inv = pow_mod(a[row][col], mod - 2, mod);
        for (int j = col; j <= m; ++j) a[row][j] = a[row][j] * inv % mod;
        for (int i = 0; i < n; ++i) {
            if (i == row || a[i][col] == 0) continue;
            long long factor = mod - a[i][col];  // adding factor * row subtracts a[i][col] * row
            for (int j = col; j <= m; ++j) a[i][j] = (a[i][j] + factor * a[row][j]) % mod;
        }
        where[col] = row;
        ++row;
    }
    for (int i = row; i < n; ++i)  // rows row..n-1 are all zero on the left
        if (a[i][m] != 0) return {0, row, {}, where};
    vector<long long> x(m, 0);
    for (int c = 0; c < m; ++c)
        if (where[c] != -1) x[c] = a[where[c]][m];
    return {row < m ? 2 : 1, row, x, where};
}

int main() {
    // The worked example of the topic page, modulo 7:
    //   3y + 6z = 5,  2x + y + 4z = 3,  4x + 5y = 4   ->  rank 2, z free, x = (3, 4, 0)
    vector<vector<long long>> a = {{0, 3, 6, 5}, {2, 1, 4, 3}, {4, 5, 0, 4}};
    GaussResult res = gauss_mod_prime(a, 7);
    if (res.status == 0) {
        cout << "-1\n";
        return 0;
    }
    cout << "rank " << res.rank << ", x =";
    for (long long v : res.x) cout << ' ' << v;
    cout << '\n';
    return 0;
}
