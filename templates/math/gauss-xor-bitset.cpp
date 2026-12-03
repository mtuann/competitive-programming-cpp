// Template: Gaussian elimination over GF(2) with bitsets (XOR systems, rank and det mod 2)
// Signal: equations "x_a xor x_b xor ... = 0/1" (lights out, parity constraints), the rank or
// determinant of a 0/1 matrix mod 2, n and m up to a few thousand.
// Assumes: rows 0..n-1 as bitset<W>, columns 0..m-1 (bit c = coefficient of x_c, 0-based),
// m < W; for gauss_xor, bit m of each row is the right-hand side.
// Exposes: gauss_xor(a, m, x) -> -1 (no solution) or the rank, one solution in x (free = 0);
//          rank_xor(a, m).  det mod 2 = (rank_xor(a, n) == n).
// Complexity: O(n * m * min(n, m) / 64) word operations; memory n * W bits.
// Main trap: W is a compile-time constant: it must exceed m (the right-hand side uses bit m).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/gaussian-elimination/

#include <bitset>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

template <size_t W>
int gauss_xor(vector<bitset<W>> a, int m, bitset<W>& x) {
    const int n = (int)a.size();
    vector<int> where(m, -1);
    int row = 0;
    for (int col = 0; col < m && row < n; ++col) {
        int sel = row;
        while (sel < n && !a[sel][col]) ++sel;
        if (sel == n) continue;
        swap(a[sel], a[row]);
        for (int i = 0; i < n; ++i)  // the pivot is 1 already: XOR it out of every other row
            if (i != row && a[i][col]) a[i] ^= a[row];
        where[col] = row++;
    }
    for (int i = row; i < n; ++i)
        if (a[i][m]) return -1;  // 0 = 1
    x.reset();
    for (int c = 0; c < m; ++c)
        if (where[c] != -1) x[c] = a[where[c]][m];
    return row;
}

template <size_t W>
int rank_xor(vector<bitset<W>> a, int m) {
    const int n = (int)a.size();
    int row = 0;
    for (int col = 0; col < m && row < n; ++col) {
        int sel = row;
        while (sel < n && !a[sel][col]) ++sel;
        if (sel == n) continue;
        swap(a[sel], a[row]);
        for (int i = row + 1; i < n; ++i)
            if (a[i][col]) a[i] ^= a[row];
        ++row;
    }
    return row;
}

int main() {
    // x0 ^ x1 = 1, x1 ^ x2 = 0, x0 ^ x2 = 1  ->  rank 2, x = (1, 0, 0)
    const int m = 3;
    vector<bitset<64>> a(3);
    a[0][0] = a[0][1] = a[0][m] = 1;
    a[1][1] = a[1][2] = 1;
    a[2][0] = a[2][2] = a[2][m] = 1;
    bitset<64> x;
    int r = gauss_xor(a, m, x);
    cout << "rank " << r << ", x = " << x[0] << x[1] << x[2] << '\n';
    return 0;
}
