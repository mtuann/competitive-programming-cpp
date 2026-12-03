// Brute force for Find Linear Recurrence: try d = 0, 1, 2, ... and solve the linear system
//   a_i = c_1 a_{i-1} + ... + c_d a_{i-d}  (d <= i < N)
// for c by Gaussian elimination modulo 998244353; the first consistent d is the answer.
// O(N^4) in the worst case: fine for the small tests (N <= 12).

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

static constexpr long long MOD = 998244353;

static long long power(long long b, long long e) {
    long long r = 1;
    for (b %= MOD; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

// Returns true and fills c[1..d] when the system for this d is consistent.
static bool solve(const vector<long long>& a, int d, vector<long long>& c) {
    int n = static_cast<int>(a.size());
    vector<vector<long long>> rows;
    for (int i = d; i < n; ++i) {
        vector<long long> r(d + 1);
        for (int j = 1; j <= d; ++j) r[j - 1] = a[i - j];
        r[d] = a[i];
        rows.push_back(r);
    }
    int m = static_cast<int>(rows.size());
    vector<int> pivot_col;
    int rank = 0;
    for (int col = 0; col < d && rank < m; ++col) {
        int piv = -1;
        for (int r = rank; r < m; ++r)
            if (rows[r][col] != 0) { piv = r; break; }
        if (piv < 0) continue;
        swap(rows[rank], rows[piv]);
        long long inv = power(rows[rank][col], MOD - 2);
        for (long long& x : rows[rank]) x = x * inv % MOD;
        for (int r = 0; r < m; ++r) {
            if (r == rank || rows[r][col] == 0) continue;
            long long f = rows[r][col];
            for (int k = 0; k <= d; ++k) rows[r][k] = ((rows[r][k] - f * rows[rank][k]) % MOD + MOD) % MOD;
        }
        pivot_col.push_back(col);
        ++rank;
    }
    for (int r = rank; r < m; ++r)
        if (rows[r][d] != 0) return false;
    c.assign(d + 1, 0);  // free unknowns = 0
    for (int r = 0; r < rank; ++r) c[pivot_col[r] + 1] = rows[r][d];
    return true;
}

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (long long& x : a) cin >> x;
    vector<long long> c;
    for (int d = 0;; ++d) {
        if (solve(a, d, c)) {
            cout << d << '\n';
            for (int j = 1; j <= d; ++j) cout << c[j] << (j == d ? "" : " ");
            cout << '\n';
            return 0;
        }
    }
}
