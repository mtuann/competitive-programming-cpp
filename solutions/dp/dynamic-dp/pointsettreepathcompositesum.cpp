// Library Checker: Point Set Tree Path Composite Sum (Fixed Root). A tree on N vertices (root 0), a value a_v on
// every vertex and a linear function f_e(x) = b_e x + c_e on every edge; P(y) applies the functions of the path
// 0 -> y to a_y, innermost first. After each update of one a_w or one (b_e, c_e), print sum_v P(v) mod 998244353.
// Dynamic DP with ordinary (+, x) 3 x 3 matrices: the state of v is (S(v), sz(v), 1) with S(v) = sum over the
// subtree of v of the path composite from v; HLD + segment tree, O(log^2 N) per update.
// Input vertices are 0-based; they are converted once to 1..N right after reading (the site's graph convention).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/dynamic-dp/
#include <cstdint>
#include <cstdio>
#include <string>
#include <vector>

using namespace std;

static constexpr uint64_t MOD = 998244353;

// The 3 x 3 matrix [[a, b, c], [0, 1, d], [0, 0, 1]] acting on (S, sz, 1): only a, b, c, d are stored,
// and the product of two such matrices has the same shape (4 multiplications instead of 27).
struct Mat {
    uint64_t a, b, c, d;
};
Mat mul(const Mat& x, const Mat& y) {
    return {x.a * y.a % MOD, (x.a * y.b + x.b) % MOD, (x.a * y.c + x.b * y.d + x.c) % MOD, (x.d + y.d) % MOD};
}

int n;
vector<vector<int>> adj;
vector<uint64_t> A, Z, eb, ec;  // A[v] = a_v + light contributions, Z[v] = 1 + light sizes; eb/ec: edge to the parent
vector<int> parent, sz, heavy, head, pos, bottom, at;
vector<Mat> t;

// (S, sz)(v) = M_v * (S, sz, 1)(heavy child); the bottom of a chain uses the vector (0, 0, 1).
Mat leaf(int v) {
    int h = heavy[v];
    return Mat{h ? eb[h] : 0, h ? ec[h] : 0, A[v], Z[v]};
}
void build(int node, int l, int r) {
    if (l == r) { t[node] = leaf(at[l]); return; }
    int m = (l + r) / 2;
    build(2 * node, l, m), build(2 * node + 1, m + 1, r);
    t[node] = mul(t[2 * node], t[2 * node + 1]);
}
void update(int node, int l, int r, int p) {
    if (l == r) { t[node] = leaf(at[l]); return; }
    int m = (l + r) / 2;
    if (p <= m) update(2 * node, l, m, p);
    else update(2 * node + 1, m + 1, r, p);
    t[node] = mul(t[2 * node], t[2 * node + 1]);
}
Mat query(int node, int l, int r, int ql, int qr) {
    if (ql <= l && r <= qr) return t[node];
    int m = (l + r) / 2;
    if (qr <= m) return query(2 * node, l, m, ql, qr);
    if (ql > m) return query(2 * node + 1, m + 1, r, ql, qr);
    return mul(query(2 * node, l, m, ql, qr), query(2 * node + 1, m + 1, r, ql, qr));
}
vector<uint64_t> headS, headZ;  // (S, sz) of every chain head, kept up to date
pair<uint64_t, uint64_t> chain(int h) {  // (S, sz) of a chain head: the last column of the chain product
    Mat p = query(1, 1, n, pos[h], bottom[h]);
    return {p.c, p.d};
}
// v's own matrix changed: recompute it and push the change up through the light edges.
void refresh(int v) {
    while (v) {
        int h = head[v];
        uint64_t s0 = headS[h], z0 = headZ[h];
        update(1, 1, n, pos[v]);
        auto [s1, z1] = chain(h);
        headS[h] = s1, headZ[h] = z1;
        int p = parent[h];
        if (p) {
            A[p] = (A[p] + eb[h] * ((s1 + MOD - s0) % MOD) + ec[h] * ((z1 + MOD - z0) % MOD)) % MOD;
            Z[p] = (Z[p] + z1 + MOD - z0) % MOD;
        }
        v = p;
    }
}

static char buf[1 << 25];
size_t blen, bpos;
uint64_t rd() {
    while (bpos < blen && (buf[bpos] < '0' || buf[bpos] > '9')) ++bpos;
    uint64_t x = 0;
    while (bpos < blen && buf[bpos] >= '0' && buf[bpos] <= '9') x = x * 10 + (buf[bpos++] - '0');
    return x;
}

int main() {
    blen = fread(buf, 1, sizeof(buf), stdin);
    n = (int)rd();
    int q = (int)rd();
    adj.assign(n + 1, {});
    A.assign(n + 1, 0), Z.assign(n + 1, 1), eb.assign(n + 1, 0), ec.assign(n + 1, 0);
    vector<uint64_t> a(n + 1);
    for (int v = 1; v <= n; ++v) a[v] = rd();
    vector<int> eu(n), ev(n), echild(n);
    vector<uint64_t> b0(n), c0(n);
    for (int i = 0; i + 1 < n; ++i) {
        eu[i] = (int)rd() + 1, ev[i] = (int)rd() + 1, b0[i] = rd(), c0[i] = rd();  // 0-based -> 1..N
        adj[eu[i]].push_back(ev[i]);
        adj[ev[i]].push_back(eu[i]);
    }
    parent.assign(n + 1, 0), sz.assign(n + 1, 1), heavy.assign(n + 1, 0), head.assign(n + 1, 0);
    pos.assign(n + 1, 0), bottom.assign(n + 1, 0), at.assign(n + 1, 0), t.resize(4 * n + 4);
    vector<int> order{1};
    for (size_t i = 0; i < order.size(); ++i)
        for (int u : adj[order[i]])
            if (u != parent[order[i]]) parent[u] = order[i], order.push_back(u);
    for (int i = 0; i + 1 < n; ++i) {
        echild[i] = parent[ev[i]] == eu[i] ? ev[i] : eu[i];
        eb[echild[i]] = b0[i], ec[echild[i]] = c0[i];
    }
    for (int i = n - 1; i > 0; --i) sz[parent[order[i]]] += sz[order[i]];
    for (int v : order)
        for (int u : adj[v])
            if (u != parent[v] && (!heavy[v] || sz[u] > sz[heavy[v]])) heavy[v] = u;
    int cur = 0;
    for (int v : order)
        if (v == 1 || heavy[parent[v]] != v)
            for (int u = v; u; u = heavy[u]) head[u] = v, pos[u] = ++cur, at[cur] = u, bottom[v] = cur;
    vector<uint64_t> S(n + 1, 0);  // plain DP once, children first
    for (int i = n - 1; i >= 0; --i) {
        int v = order[i];
        A[v] = (A[v] + a[v]) % MOD;
        int h = heavy[v];
        S[v] = (A[v] + (h ? eb[h] * S[h] + ec[h] * (uint64_t)sz[h] : 0)) % MOD;
        int p = parent[v];
        if (p && heavy[p] != v) A[p] = (A[p] + eb[v] * S[v] + ec[v] * (uint64_t)sz[v]) % MOD, Z[p] += sz[v];
    }
    build(1, 1, n);
    headS.assign(n + 1, 0), headZ.assign(n + 1, 0);
    for (int v = 1; v <= n; ++v)
        if (head[v] == v) headS[v] = S[v], headZ[v] = sz[v];
    string out;
    char tmp[24];
    while (q--) {
        if (rd() == 0) {
            int w = (int)rd() + 1;
            uint64_t x = rd();
            A[w] = (A[w] + x + MOD - a[w]) % MOD;
            a[w] = x;
            refresh(w);
        } else {
            int e = (int)rd();
            uint64_t y = rd(), z = rd();
            int c = echild[e], p = parent[c];
            if (heavy[p] == c) {
                eb[c] = y, ec[c] = z;  // part of p's matrix
            } else {                   // a light edge: patch p's light sum with the new function
                uint64_t s = headS[c], zc = headZ[c];
                A[p] = (A[p] + (y + MOD - eb[c]) * s + (z + MOD - ec[c]) * zc) % MOD;
                eb[c] = y, ec[c] = z;
            }
            refresh(p);
        }
        int len = snprintf(tmp, sizeof(tmp), "%llu\n", (unsigned long long)headS[1]);
        out.append(tmp, len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
}
