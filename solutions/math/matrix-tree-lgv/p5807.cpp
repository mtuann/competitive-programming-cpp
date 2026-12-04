// Problem: Luogu P5807 - 【模板】BEST 定理 | Which Dreamed It
// Judge: Luogu (https://www.luogu.com.cn/problem/P5807)
// Topic: BEST theorem on top of the matrix-tree theorem (templates/math/matrix-tree.cpp, used verbatim)
// Input: T tests; each: n, then for every room i: s and s target rooms (one key = one arc i -> target).
//        T <= 15, n <= 100, total keys per test <= 3141592.
// Output: the number of orders of using all keys that start and end in room 1, modulo 1e6 + 3.
// Answer: 1 if there are no keys; 0 unless in-degree = out-degree everywhere and room 1 has a key; otherwise
//         t_1 * deg(1)! * prod over other rooms with keys of (deg(v) - 1)!, t_1 = arborescences towards room 1
//         on the rooms that have keys (0 if they are not connected).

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

static int read_int() {
    int c = getchar(), x = 0;
    while (c != EOF && (c < '0' || c > '9')) c = getchar();
    while (c >= '0' && c <= '9') x = x * 10 + (c - '0'), c = getchar();
    return x;
}

int main() {
    const long long MOD = 1000003LL;
    const int MAXK = 3141592 + 5;
    vector<long long> fact(MAXK + 1, 1);
    for (int i = 1; i <= MAXK; ++i) fact[i] = fact[i - 1] * i % MOD;  // 0 from i = MOD on
    int T = read_int();
    while (T--) {
        int n = read_int();
        vector<pair<int, int>> arcs;
        vector<int> outdeg(n + 1, 0), indeg(n + 1, 0);
        for (int u = 1; u <= n; ++u) {
            int s = read_int();
            for (int i = 0; i < s; ++i) {
                int v = read_int();
                arcs.push_back({u, v});
                ++outdeg[u], ++indeg[v];
            }
        }
        if (arcs.empty()) {
            printf("1\n");
            continue;
        }
        bool euler = outdeg[1] > 0;
        for (int v = 1; v <= n; ++v) euler = euler && indeg[v] == outdeg[v];
        if (!euler) {
            printf("0\n");
            continue;
        }
        vector<int> id(n + 1, 0);  // only rooms that have keys take part in the trees
        int k = 0;
        for (int v = 1; v <= n; ++v)
            if (outdeg[v] > 0) id[v] = ++k;
        MatrixTree mt(k, MatrixTree::IN_TREE, MOD);
        for (auto [u, v] : arcs) mt.add_edge(id[u], id[v]);
        long long ans = mt.count(id[1]) * fact[outdeg[1]] % MOD;
        for (int v = 2; v <= n; ++v)
            if (outdeg[v] > 0) ans = ans * fact[outdeg[v] - 1] % MOD;
        printf("%lld\n", ans);
    }
    return 0;
}
