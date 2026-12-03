// Template: determinant, rank, inverse and LUP decomposition of a matrix modulo a prime
// Signal: "det(A) mod p", "rank of A over F_p", "A^{-1} or -1", or many systems A x = b with
// the same square A (factor once, solve each b in O(n^2)).
// Assumes: mod is prime and mod < 2^31; entries in [0, mod); rows and columns 0-based;
// det_mod, inverse_mod and lup_decompose need a square n x n matrix (n >= 1).
// Exposes: det_mod(a, mod), rank_mod(a, mod), inverse_mod(a, mod, inv),
//          lup_decompose(a, mod) -> LUP {lu, perm, ok}, lup_solve(f, b, mod).
// Complexity: O(n^3) each (rank: O(n * m * min(n, m))); lup_solve O(n^2); memory O(n^2).
// Main trap: a row swap flips the sign of the determinant; forgetting it gives -det.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/gaussian-elimination/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

using Mat = vector<vector<long long>>;

long long la_pow(long long a, long long e, long long mod) {
    long long r = 1 % mod;
    a %= mod;
    for (; e > 0; e >>= 1, a = a * a % mod)
        if (e & 1) r = r * a % mod;
    return r;
}

// Forward elimination only (zeros below each pivot): det = (-1)^swaps * product of pivots.
long long det_mod(Mat a, long long mod) {
    const int n = (int)a.size();
    long long det = 1;
    for (int col = 0; col < n; ++col) {
        int sel = col;
        while (sel < n && a[sel][col] == 0) ++sel;
        if (sel == n) return 0;  // no pivot in this column: det = 0
        if (sel != col) {
            swap(a[sel], a[col]);
            det = (mod - det) % mod;  // a swap changes the sign
        }
        det = det * a[col][col] % mod;
        long long inv = la_pow(a[col][col], mod - 2, mod);
        for (int i = col + 1; i < n; ++i) {
            if (a[i][col] == 0) continue;
            long long f = a[i][col] * inv % mod;
            for (int j = col; j < n; ++j) a[i][j] = (a[i][j] - f * a[col][j] % mod + mod) % mod;
        }
    }
    return det;
}

int rank_mod(Mat a, long long mod) {
    const int n = (int)a.size(), m = n ? (int)a[0].size() : 0;
    int row = 0;
    for (int col = 0; col < m && row < n; ++col) {
        int sel = row;
        while (sel < n && a[sel][col] == 0) ++sel;
        if (sel == n) continue;
        swap(a[sel], a[row]);
        long long inv = la_pow(a[row][col], mod - 2, mod);
        for (int i = row + 1; i < n; ++i) {
            if (a[i][col] == 0) continue;
            long long f = a[i][col] * inv % mod;
            for (int j = col; j < m; ++j) a[i][j] = (a[i][j] - f * a[row][j] % mod + mod) % mod;
        }
        ++row;
    }
    return row;
}

// Gauss-Jordan on [A | I]: when the left half becomes I, the right half is A^{-1}.
bool inverse_mod(Mat a, long long mod, Mat& inv) {
    const int n = (int)a.size();
    for (int i = 0; i < n; ++i) {
        a[i].resize(2 * n, 0);
        a[i][n + i] = 1;
    }
    for (int col = 0; col < n; ++col) {
        int sel = col;
        while (sel < n && a[sel][col] == 0) ++sel;
        if (sel == n) return false;  // singular
        swap(a[sel], a[col]);
        long long iv = la_pow(a[col][col], mod - 2, mod);
        for (int j = 0; j < 2 * n; ++j) a[col][j] = a[col][j] * iv % mod;
        for (int i = 0; i < n; ++i) {
            if (i == col || a[i][col] == 0) continue;
            long long f = a[i][col];
            for (int j = 0; j < 2 * n; ++j) a[i][j] = (a[i][j] - f * a[col][j] % mod + mod) % mod;
        }
    }
    inv.assign(n, vector<long long>(n));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) inv[i][j] = a[i][n + j];
    return true;
}

// P A = L U: L unit lower triangular (stored below the diagonal of lu), U upper (on and above).
// perm[i] = original row that ends up in row i. ok = false when A is singular.
struct LUP {
    Mat lu;
    vector<int> perm;
    bool ok;
};

LUP lup_decompose(Mat a, long long mod) {
    const int n = (int)a.size();
    vector<int> perm(n);
    for (int i = 0; i < n; ++i) perm[i] = i;
    for (int col = 0; col < n; ++col) {
        int sel = col;
        while (sel < n && a[sel][col] == 0) ++sel;
        if (sel == n) return {a, perm, false};
        swap(a[sel], a[col]);
        swap(perm[sel], perm[col]);
        long long inv = la_pow(a[col][col], mod - 2, mod);
        for (int i = col + 1; i < n; ++i) {
            long long f = a[i][col] * inv % mod;
            a[i][col] = f;  // the multiplier is the entry of L
            if (f == 0) continue;
            for (int j = col + 1; j < n; ++j) a[i][j] = (a[i][j] - f * a[col][j] % mod + mod) % mod;
        }
    }
    return {a, perm, true};
}

// Solves A x = b with a successful factorization: L y = P b (forward), then U x = y (backward).
vector<long long> lup_solve(const LUP& f, const vector<long long>& b, long long mod) {
    const int n = (int)f.lu.size();
    vector<long long> x(n);
    for (int i = 0; i < n; ++i) {
        long long s = b[f.perm[i]];
        for (int j = 0; j < i; ++j) s = (s - f.lu[i][j] * x[j] % mod + mod) % mod;
        x[i] = s;
    }
    for (int i = n - 1; i >= 0; --i) {
        long long s = x[i];
        for (int j = i + 1; j < n; ++j) s = (s - f.lu[i][j] * x[j] % mod + mod) % mod;
        x[i] = s * la_pow(f.lu[i][i], mod - 2, mod) % mod;
    }
    return x;
}

int main() {
    const long long MOD = 998244353;
    Mat a = {{3, 1, 4}, {1, 5, 9}, {2, 6, 5}};
    cout << "det = " << det_mod(a, MOD) << ", rank = " << rank_mod(a, MOD) << '\n';  // det = -90
    Mat inv;
    if (inverse_mod(a, MOD, inv)) cout << "inverse row 0: " << inv[0][0] << ' ' << inv[0][1] << ' ' << inv[0][2] << '\n';
    LUP f = lup_decompose(a, MOD);
    vector<long long> x = lup_solve(f, {8, 15, 13}, MOD);  // x = (1, 1, 1)
    cout << "x = " << x[0] << ' ' << x[1] << ' ' << x[2] << '\n';
    return 0;
}
