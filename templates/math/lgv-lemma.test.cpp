// Stress test: LGV lemma on DAGs.
// Claims checked: (1) lgv_dag equals the signed sum over vertex-disjoint path systems (all paths enumerated, every
// permutation, weighted arcs, parallel arcs, shuffled vertex labels, repeated sources), on random DAGs; (2) on grids
// with sources and sinks in order (planar, only the identity permutation possible) it equals the plain count of
// disjoint path tuples; (3) a non-planar DAG where the signed sum and the plain count differ; (4) Luogu P6657's
// first sample cases (3 and 155) via the grid DAG.
#define main template_demo_main
#include "lgv-lemma.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(6657);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }
using Arcs = vector<tuple<int, int, long long>>;
const long long P = 998244353LL;

// all paths from s: (vertex mask, weight product)
static void paths(int u, int t, int mask, long long w, const vector<vector<pair<int, long long>>> &out, vector<pair<int, long long>> &res) {
    if (u == t) res.push_back({mask, w});
    for (auto [v, x] : out[u]) paths(v, t, mask | (1 << v), w * x % P, out, res);
}

// returns {signed sum, plain count}
static pair<long long, long long> brute(int n, const Arcs &arcs, const vector<int> &src, const vector<int> &dst) {
    vector<vector<pair<int, long long>>> out(n + 1);
    for (auto [u, v, w] : arcs) out[u].push_back({v, w % P});
    int k = static_cast<int>(src.size());
    vector<vector<vector<pair<int, long long>>>> all(k, vector<vector<pair<int, long long>>>(k));
    for (int i = 0; i < k; ++i)
        for (int j = 0; j < k; ++j) paths(src[i], dst[j], 1 << src[i], 1, out, all[i][j]);
    vector<int> perm(k);
    iota(perm.begin(), perm.end(), 0);
    long long signed_sum = 0, plain = 0;
    do {
        int inv = 0;
        for (int i = 0; i < k; ++i)
            for (int j = i + 1; j < k; ++j) inv += perm[i] > perm[j];
        long long here = 0;
        auto rec = [&](auto &self, int i, int used, long long w) -> void {
            if (i == k) {
                here = (here + w) % P;
                return;
            }
            for (auto [mask, x] : all[i][perm[i]])
                if (!(mask & used)) self(self, i + 1, used | mask, w * x % P);
        };
        rec(rec, 0, 0, 1);
        signed_sum = (signed_sum + ((inv & 1) ? P - here : here)) % P;
        plain = (plain + here) % P;
    } while (next_permutation(perm.begin(), perm.end()));
    return {signed_sum, plain};
}

static Arcs grid(int rows, int cols) {  // vertex (r, c) = (r - 1) * cols + c, steps right and down
    Arcs a;
    for (int r = 1; r <= rows; ++r)
        for (int c = 1; c <= cols; ++c) {
            int id = (r - 1) * cols + c;
            if (c < cols) a.push_back({id, id + 1, 1});
            if (r < rows) a.push_back({id, id + cols, 1});
        }
    return a;
}

int main() {
    // (1) random DAGs, labels shuffled
    for (int it = 0; it < 4000; ++it) {
        int n = rnd(1, 9);
        vector<int> label(n + 1);
        iota(label.begin(), label.end(), 0);
        shuffle(label.begin() + 1, label.end(), rng);
        Arcs arcs;
        int m = rnd(0, 16);
        for (int e = 0; e < m && n >= 2; ++e) {
            int u = rnd(1, n - 1), v = rnd(u + 1, n);
            arcs.push_back({label[u], label[v], rnd(0, 4) == 0 ? rnd(2, 1000000) : 1});
        }
        int k = rnd(0, min(3, n));
        vector<int> src(k), dst(k);
        for (int &x : src) x = rnd(1, n);
        for (int &x : dst) x = rnd(1, n);
        assert(lgv_dag(n, arcs, src, dst, P) == brute(n, arcs, src, dst).first);
    }
    // (2) grids, sources on the top row and sinks on the bottom row, both left to right: signed sum = plain count
    for (int it = 0; it < 300; ++it) {
        int rows = rnd(1, 4), cols = rnd(1, 4), k = rnd(1, min(3, cols));
        vector<int> top(cols), bottom(cols);
        iota(top.begin(), top.end(), 1);
        shuffle(top.begin(), top.end(), rng);
        top.resize(k);
        sort(top.begin(), top.end());
        for (int i = 0; i < cols; ++i) bottom[i] = (rows - 1) * cols + i + 1;
        shuffle(bottom.begin(), bottom.end(), rng);
        bottom.resize(k);
        sort(bottom.begin(), bottom.end());
        auto [s, plain] = brute(rows * cols, grid(rows, cols), top, bottom);
        assert(s == plain);
        assert(lgv_dag(rows * cols, grid(rows, cols), top, bottom, P) == plain);
    }
    // (3) non-planar: 1 -> 3, 1 -> 4, 2 -> 3, 2 -> 4 (two crossing systems): det = 1 - 1 = 0 but 2 disjoint systems exist
    {
        Arcs a = {{1, 3, 1}, {1, 4, 1}, {2, 3, 1}, {2, 4, 1}};
        auto [s, plain] = brute(4, a, {1, 2}, {3, 4});
        assert(s == 0 && plain == 2 && lgv_dag(4, a, {1, 2}, {3, 4}, P) == 0);
    }
    // (4) Luogu P6657 sample cases 1 and 2: n x n board, pieces from (a_i, 1) to (b_i, n), steps (x+1, y) or (x, y+1)
    auto board = [&](int n, vector<int> a, vector<int> b) {
        // vertex (x, y) = (y - 1) * n + x; moving x+1 or y+1
        Arcs arcs;
        for (int y = 1; y <= n; ++y)
            for (int x = 1; x <= n; ++x) {
                int id = (y - 1) * n + x;
                if (x < n) arcs.push_back({id, id + 1, 1});
                if (y < n) arcs.push_back({id, id + n, 1});
            }
        vector<int> src, dst;
        for (int v : a) src.push_back(v);
        for (int v : b) dst.push_back((n - 1) * n + v);
        return lgv_dag(n * n, arcs, src, dst, P);
    };
    assert(board(3, {1, 2}, {2, 3}) == 3);
    assert(board(5, {1, 3}, {3, 5}) == 155);
    assert(board(10, {3, 4, 5, 7, 9}, {5, 7, 8, 9, 10}) == 2047320);
    cout << "lgv-lemma: all tests passed\n";
    return 0;
}
