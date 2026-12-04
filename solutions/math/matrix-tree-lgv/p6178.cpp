// Problem: Luogu P6178 - 【模板】Matrix-Tree 定理 (Matrix-Tree Theorem)
// Judge: Luogu (https://www.luogu.com.cn/problem/P6178)
// Topic: Kirchhoff's matrix-tree theorem (templates/math/matrix-tree.cpp, used verbatim)
// Input: n m t, then m lines "u v w"; t = 0 undirected, t = 1 directed (count out-trees rooted at 1).
//        n <= 300, m <= 1e5, 1 <= w <= 1e9; parallel edges and self-loops possible.
// Output: the sum over spanning trees of the product of their edge weights, modulo 1e9 + 7.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

using Mat = vector<vector<long long>>;

long long mt_pow(long long a, long long e, long long mod) {
    long long r = 1 % mod;
    for (a %= mod; e > 0; e >>= 1, a = a * a % mod)
        if (e & 1) r = r * a % mod;
    return r;
}

// Gaussian elimination to upper-triangular form: det = (-1)^swaps * product of the pivots.
long long det_mod_prime(Mat a, long long p) {
    int k = static_cast<int>(a.size());
    long long det = 1 % p;
    for (int c = 0; c < k; ++c) {
        int piv = c;
        while (piv < k && a[piv][c] == 0) ++piv;
        if (piv == k) return 0;  // no pivot in this column: singular
        if (piv != c) swap(a[piv], a[c]), det = (p - det) % p;
        det = det * a[c][c] % p;
        long long inv = mt_pow(a[c][c], p - 2, p);
        for (int r = c + 1; r < k; ++r) {
            if (a[r][c] == 0) continue;
            long long f = a[r][c] * inv % p;
            for (int j = c; j < k; ++j) a[r][j] = ((a[r][j] - f * a[c][j]) % p + p) % p;
        }
    }
    return det;
}

// Any modulus: clear column c by the Euclidean algorithm on rows c and r (integer multiples only, no inverses).
long long det_mod_any(Mat a, long long m) {
    int k = static_cast<int>(a.size());
    long long det = 1 % m;
    for (int c = 0; c < k; ++c) {
        for (int r = c + 1; r < k; ++r) {
            while (a[r][c] != 0) {  // gcd steps: (a[c][c], a[r][c]) -> (a[r][c], a[c][c] mod a[r][c])
                long long q = a[c][c] / a[r][c];
                for (int j = c; j < k; ++j) a[c][j] = ((a[c][j] - q * a[r][j]) % m + m) % m;
                swap(a[c], a[r]);
                det = (m - det) % m;  // each swap flips the sign
            }
        }
        det = det * a[c][c] % m;
    }
    return det;
}

struct MatrixTree {
    enum Kind { UNDIRECTED, OUT_TREE, IN_TREE };
    int n;
    Kind kind;
    long long mod;
    Mat lap;  // Laplacian, 1-based

    MatrixTree(int n, Kind kind, long long mod) : n(n), kind(kind), mod(mod), lap(n + 1, vector<long long>(n + 1, 0)) {}

    void add(int i, int j, long long w) { lap[i][j] = ((lap[i][j] + w) % mod + mod) % mod; }

    void add_edge(int u, int v, long long w = 1) {  // directed kinds: an edge u -> v
        if (u == v) return;
        w %= mod;
        if (kind == UNDIRECTED) add(u, u, w), add(v, v, w), add(u, v, -w), add(v, u, -w);
        else if (kind == OUT_TREE) add(v, v, w), add(u, v, -w);  // v gets its one parent edge
        else add(u, u, w), add(u, v, -w);                          // u keeps its one edge to the parent
    }

    // Delete the row and column of root; the determinant of the rest is the weighted count.
    long long count(int root = 1, bool mod_is_prime = true) const {
        Mat a;
        for (int i = 1; i <= n; ++i) {
            if (i == root) continue;
            vector<long long> row;
            for (int j = 1; j <= n; ++j)
                if (j != root) row.push_back(lap[i][j]);
            a.push_back(row);
        }
        return mod_is_prime ? det_mod_prime(a, mod) : det_mod_any(a, mod);
    }
};

int main() {
    int n, m, t;
    if (scanf("%d %d %d", &n, &m, &t) != 3) return 0;
    MatrixTree mt(n, t == 0 ? MatrixTree::UNDIRECTED : MatrixTree::OUT_TREE, 1000000007LL);
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long w;
        if (scanf("%d %d %lld", &u, &v, &w) != 3) return 0;
        mt.add_edge(u, v, w);  // a directed edge u -> v: the out-tree needs one edge into every non-root vertex
    }
    printf("%lld\n", mt.count(1));
    return 0;
}
