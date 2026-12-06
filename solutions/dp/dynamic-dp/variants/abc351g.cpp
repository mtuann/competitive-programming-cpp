// AtCoder ABC351 G - Hash on Tree, second route: heavy-light decomposition + segment trees of affine maps.
// f(v) = A_v + L_v * f(heavy child of v), where L_v = product of f over the light children (a leaf: L = 1,
// and its "heavy child" value is 0). So every vertex is the map x -> L_v x + A_v, and f(head of a heavy
// path) is the composition of the maps along the path (top first) applied to 0.
// An update walks up O(log N) heavy paths; at each light edge (head h, parent p) the factor f(h) of L_p
// changes from old to new. f can be 0 mod p, which has no inverse, so L_p is kept as
// (product of the NONZERO factors, number of zero factors): removing a 0 decrements the count, removing
// a nonzero value multiplies by its inverse.
// O((N + Q log N) (log N + log MOD)) time, O(N) memory.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/dynamic-dp/
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 998244353;

long long power(long long b, long long e) {
    long long r = 1;
    b %= MOD;
    while (e) {
        if (e & 1) r = r * b % MOD;
        b = b * b % MOD;
        e >>= 1;
    }
    return r;
}

struct Aff {  // x -> a x + b
    long long a = 1, b = 0;
};
Aff compose(const Aff &T, const Aff &B) { return {T.a * B.a % MOD, (T.a * B.b + T.b) % MOD}; }  // T(B(x))

int n;
vector<Aff> seg;  // over HLD positions; a heavy path occupies consecutive positions, top first

void seg_set(int i, const Aff &v) {
    i += n;
    seg[i] = v;
    for (i >>= 1; i >= 1; i >>= 1) seg[i] = compose(seg[2 * i], seg[2 * i + 1]);
}
Aff seg_query(int l, int r) {  // composition of positions l..r (inclusive), the lower position applied first
    Aff left, right;
    for (l += n, r += n + 1; l < r; l >>= 1, r >>= 1) {
        if (l & 1) left = compose(left, seg[l++]);
        if (r & 1) right = compose(seg[--r], right);
    }
    return compose(left, right);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> n >> q;
    vector<int> par(n + 1, 0);
    vector<vector<int>> ch(n + 1);
    for (int i = 2; i <= n; ++i) cin >> par[i], ch[par[i]].push_back(i);
    vector<long long> A(n + 1);
    for (int i = 1; i <= n; ++i) cin >> A[i];

    // sizes and heavy children: p_i < i, so children have larger numbers than their parent
    vector<int> sz(n + 1, 1), heavy(n + 1, 0);
    for (int v = n; v >= 2; --v) sz[par[v]] += sz[v];
    for (int v = 1; v <= n; ++v)
        for (int c : ch[v])
            if (!heavy[v] || sz[c] > sz[heavy[v]]) heavy[v] = c;

    // positions: walk each heavy path from its head; heads are the root and every light child
    vector<int> pos(n + 1), head(n + 1), tail(n + 1);  // tail[h] = last vertex of the path headed by h
    int cur = 0;
    vector<int> stk = {1};
    while (!stk.empty()) {
        int h = stk.back();
        stk.pop_back();
        for (int v = h; v; v = heavy[v]) {
            head[v] = h, pos[v] = cur++, tail[h] = v;
            for (int c : ch[v])
                if (c != heavy[v]) stk.push_back(c);
        }
    }

    // initial f bottom-up and light products (nonzero product, zero count)
    vector<long long> f(n + 1), nz(n + 1, 1);
    vector<int> zeros(n + 1, 0);
    for (int v = n; v >= 1; --v) {
        for (int c : ch[v])
            if (c != heavy[v]) {
                if (f[c] == 0) ++zeros[v];
                else nz[v] = nz[v] * f[c] % MOD;
            }
        long long L = zeros[v] ? 0 : nz[v];
        f[v] = (A[v] + (heavy[v] ? L * f[heavy[v]] : 0)) % MOD;
    }
    seg.assign(2 * n, Aff());
    auto vertex_map = [&](int v) { return Aff{zeros[v] ? 0 : nz[v], A[v]}; };
    for (int v = 1; v <= n; ++v) seg[n + pos[v]] = vertex_map(v);
    for (int i = n - 1; i >= 1; --i) seg[i] = compose(seg[2 * i], seg[2 * i + 1]);
    vector<long long> fh(n + 1);  // f of each head, as last folded into its parent
    for (int v = 1; v <= n; ++v)
        if (head[v] == v) fh[v] = f[v];

    while (q--) {
        int v;
        long long x;
        cin >> v >> x;
        A[v] = x;
        seg_set(pos[v], vertex_map(v));
        while (true) {
            int h = head[v];
            long long nf = seg_query(pos[h], pos[tail[h]]).b;  // applied to 0
            long long of = fh[h];
            fh[h] = nf;
            if (h == 1) break;
            int p = par[h];
            if (of == 0) --zeros[p];
            else nz[p] = nz[p] * power(of, MOD - 2) % MOD;
            if (nf == 0) ++zeros[p];
            else nz[p] = nz[p] * nf % MOD;
            seg_set(pos[p], vertex_map(p));
            v = p;
        }
        cout << fh[1] << '\n';
    }
    return 0;
}
