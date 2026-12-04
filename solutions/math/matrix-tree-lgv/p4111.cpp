// Problem: Luogu P4111 - [HEOI2015] 小 Z 的房间 (Little Z's Rooms)
// Judge: Luogu (https://www.luogu.com.cn/problem/P4111)
// Topic: matrix-tree theorem modulo a composite number (templates/math/matrix-tree.cpp, used verbatim)
// Input: n m (1 <= n, m <= 9), then n rows of '.' (room) and '*' (pillar).
// Output: the number of ways to open walls between adjacent rooms so that the rooms form a tree, modulo 1e9.
// 1e9 = 2^9 * 5^9 is not prime: Fermat inverses do not exist, so the determinant uses det_mod_any (Euclid).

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
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<vector<char>> g(n, vector<char>(m + 1));
    for (auto &row : g) scanf("%s", row.data());
    vector<vector<int>> id(n, vector<int>(m, 0));
    int rooms = 0;
    for (int r = 0; r < n; ++r)
        for (int c = 0; c < m; ++c)
            if (g[r][c] == '.') id[r][c] = ++rooms;
    MatrixTree mt(rooms, MatrixTree::UNDIRECTED, 1000000000LL);
    for (int r = 0; r < n; ++r)
        for (int c = 0; c < m; ++c) {
            if (!id[r][c]) continue;
            if (r + 1 < n && id[r + 1][c]) mt.add_edge(id[r][c], id[r + 1][c]);
            if (c + 1 < m && id[r][c + 1]) mt.add_edge(id[r][c], id[r][c + 1]);
        }
    printf("%lld\n", mt.count(1, false));
    return 0;
}
