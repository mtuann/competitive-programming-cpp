// Stress test for series-parallel.cpp:
//  1. graphs grown by random series and parallel expansions from the edge s - t are recognized; the decomposition
//     tree uses every input edge once as a leaf, every node's terminals match its children, the root is s - t;
//     max_independent_set against a brute force over all vertex subsets;
//  2. random multigraphs: build against a naive reducer that rescans the whole edge-count matrix for any applicable
//     operation (in any order) until none applies;
//  3. random simple connected graphs with terminals 1 and n: build against the "well-designed" property of ICPC APC
//     2026 G, checked by listing every simple path from 1 to n (every vertex on some path, no two vertices seen in
//     both orders), which the official analysis proves equivalent to series-parallel;
//  4. the three APC 2026 G samples, answered by adding every missing edge in turn: 4, bad, 23336;
//  5. a long path (n = 2e5) with extra parallel copies: no recursion, MIS against the path DP;
//  6. spanning trees and separating 2-forests against listing every edge subset, resistance against forests / trees and
//     against the Laplacian system; degenerate inputs (s = t, a loop, an isolated vertex, n = 2, no edges);
//  7. treewidth_at_most_2 on every simple graph with n <= 5 and on random graphs with n = 6, against the best elimination order
//     (a DP over vertex subsets) and against a search for a K4 minor; build(G, s, t) against "G + st has no cut vertex
//     and treewidth <= 2", and m <= 2n - 3.
#define main template_demo_main
#include "series-parallel.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <functional>
#include <random>
#include <set>

mt19937_64 rng(20261204);
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

// grow a series-parallel graph on vertices 1..n with terminals 1 and 2, then relabel randomly
struct Grown {
    int n, s, t;
    vector<pair<int, int>> e;
};
Grown grow(int steps, bool simple) {
    vector<pair<int, int>> e{{1, 2}};
    int n = 2;
    for (int i = 0; i < steps; ++i) {
        int k = rnd(0, (int)e.size() - 1);
        auto [x, y] = e[k];
        if (rng() % 2) {  // series: subdivide the edge
            ++n;
            e[k] = {x, n};
            e.push_back({n, y});
        } else if (!simple) {
            e.push_back({x, y});
        } else {  // parallel, kept simple: a new path x - v - y next to the edge
            ++n;
            e.push_back({x, n});
            e.push_back({n, y});
        }
    }
    vector<int> perm(n + 1);
    for (int i = 0; i <= n; ++i) perm[i] = i;
    shuffle(perm.begin() + 1, perm.end(), rng);
    for (auto &[x, y] : e) {
        x = perm[x], y = perm[y];
        if (rng() % 2) swap(x, y);
    }
    shuffle(e.begin(), e.end(), rng);
    return {n, perm[1], perm[2], e};
}

long long brute_mis(int n, const vector<pair<int, int>> &e, const vector<long long> &w) {
    long long best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        bool ok = true;
        for (auto [x, y] : e) ok &= !((mask >> (x - 1) & 1) && (mask >> (y - 1) & 1));
        if (!ok) continue;
        long long s = 0;
        for (int v = 1; v <= n; ++v)
            if (mask >> (v - 1) & 1) s += w[v];
        best = max(best, s);
    }
    return best;
}

bool naive_sp(int n, const vector<pair<int, int>> &e, int s, int t) {
    vector<vector<int>> c(n + 1, vector<int>(n + 1, 0));
    for (auto [x, y] : e) {
        if (x == y) return false;
        ++c[x][y], ++c[y][x];
    }
    vector<char> alive(n + 1, 1);
    for (bool changed = true; changed;) {
        changed = false;
        for (int x = 1; x <= n && !changed; ++x)
            for (int y = 1; y <= n && !changed; ++y)
                if (c[x][y] > 1) c[x][y] = c[y][x] = 1, changed = true;
        for (int v = 1; v <= n && !changed; ++v) {
            if (!alive[v] || v == s || v == t) continue;
            vector<int> nb;
            for (int x = 1; x <= n; ++x)
                for (int k = 0; k < c[v][x]; ++k) nb.push_back(x);
            if (nb.size() == 2 && nb[0] != nb[1]) {
                c[v][nb[0]] = c[nb[0]][v] = c[v][nb[1]] = c[nb[1]][v] = 0;
                ++c[nb[0]][nb[1]], ++c[nb[1]][nb[0]];
                alive[v] = 0, changed = true;
            }
        }
    }
    int cnt = 0, edges = 0;
    for (int v = 1; v <= n; ++v) cnt += alive[v];
    for (int x = 1; x <= n; ++x)
        for (int y = x + 1; y <= n; ++y) edges += c[x][y];
    return cnt == 2 && edges == 1 && c[s][t] == 1;
}

// (no isolated vertices in the input) the same rules, each time a uniformly random one among all that apply: the order must not matter
bool random_order_sp(int n, vector<pair<int, int>> e, int s, int t) {
    for (;;) {
        vector<array<int, 3>> moves;  // {0, i, j}: merge parallel edges i, j; {v, i, j}: series at v, its edges i, j
        vector<vector<int>> inc(n + 1);
        for (int i = 0; i < (int)e.size(); ++i) {
            if (e[i].first == e[i].second) return false;
            inc[e[i].first].push_back(i), inc[e[i].second].push_back(i);
            for (int j = 0; j < i; ++j)
                if (minmax(e[i].first, e[i].second) == minmax(e[j].first, e[j].second)) moves.push_back({0, j, i});
        }
        auto other = [&](int i, int v) { return e[i].first ^ e[i].second ^ v; };
        for (int v = 1; v <= n; ++v)
            if (v != s && v != t && inc[v].size() == 2 && other(inc[v][0], v) != other(inc[v][1], v))
                moves.push_back({v, inc[v][0], inc[v][1]});
        if (moves.empty()) return e.size() == 1 && minmax(e[0].first, e[0].second) == minmax(s, t);
        auto [v, i, j] = moves[rng() % moves.size()];  // i < j
        if (v) e[i] = {other(i, v), other(j, v)};
        e.erase(e.begin() + j);
    }
}

// APC 2026 G "well-designed", terminals 1 and n, for a simple connected graph
bool well_designed(int n, const vector<pair<int, int>> &e) {
    vector<vector<int>> adj(n + 1);
    for (auto [x, y] : e) adj[x].push_back(y), adj[y].push_back(x);
    vector<char> on(n + 1, 0), used(n + 1, 0);
    vector<vector<char>> before(n + 1, vector<char>(n + 1, 0));
    vector<int> path;
    function<void(int)> dfs = [&](int v) {
        on[v] = 1, path.push_back(v);
        if (v == n) {
            for (int i = 0; i < (int)path.size(); ++i) {
                used[path[i]] = 1;
                for (int j = i + 1; j < (int)path.size(); ++j) before[path[i]][path[j]] = 1;
            }
        } else {
            for (int x : adj[v])
                if (!on[x]) dfs(x);
        }
        on[v] = 0, path.pop_back();
    };
    dfs(1);
    for (int i = 2; i < n; ++i) {
        if (!used[i]) return false;
        for (int j = 2; j < n; ++j)
            if (i != j && before[i][j] && before[j][i]) return false;
    }
    return true;
}

bool connected(int n, const vector<pair<int, int>> &e) {
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    function<int(int)> f = [&](int x) { return p[x] == x ? x : p[x] = f(p[x]); };
    int comp = n;
    for (auto [x, y] : e)
        if (f(x) != f(y)) p[f(x)] = f(y), --comp;
    return comp == 1;
}

// number of spanning trees, and of spanning 2-forests separating s and t, over all edge subsets
pair<long long, long long> brute_trees(int n, const vector<pair<int, int>> &e, int s, int t) {
    long long trees = 0, forests = 0;
    for (int mask = 0; mask < (1 << e.size()); ++mask) {
        int k = __builtin_popcount(mask);
        if (k != n - 1 && k != n - 2) continue;
        vector<int> p(n + 1);
        for (int i = 0; i <= n; ++i) p[i] = i;
        auto f = [&](int x) {
            while (p[x] != x) x = p[x];
            return x;
        };
        bool ok = true;
        for (int i = 0; i < (int)e.size() && ok; ++i)
            if (mask >> i & 1) {
                int x = f(e[i].first), y = f(e[i].second);
                ok = x != y, p[x] = y;
            }
        if (!ok) continue;
        if (k == n - 1) ++trees;
        else forests += f(s) != f(t);
    }
    return {trees, forests};
}

// potential of s when one unit of current enters at s and leaves at t (potential 0): Gaussian elimination
double laplacian_resistance(int n, const vector<pair<int, int>> &e, const vector<double> &r, int s, int t) {
    vector<vector<double>> a(n + 1, vector<double>(n + 2, 0));
    for (int i = 0; i < (int)e.size(); ++i) {
        auto [x, y] = e[i];
        a[x][x] += 1 / r[i], a[y][y] += 1 / r[i], a[x][y] -= 1 / r[i], a[y][x] -= 1 / r[i];
    }
    for (int j = 1; j <= n + 1; ++j) a[t][j] = 0;
    a[t][t] = 1, a[s][n + 1] = 1;
    for (int c = 1; c <= n; ++c) {
        int p = c;
        for (int i = c; i <= n; ++i)
            if (fabs(a[i][c]) > fabs(a[p][c])) p = i;
        swap(a[c], a[p]);
        for (int i = 1; i <= n; ++i)
            if (i != c)
                for (int j = n + 1; j >= c; --j) a[i][j] -= a[i][c] / a[c][c] * a[c][j];
    }
    return a[s][n + 1] / a[s][s];
}

using Adj = vector<int>;  // adjacency masks, vertices 0..n-1
Adj masks(int n, const vector<pair<int, int>> &e) {
    Adj g(n, 0);
    for (auto [x, y] : e) g[x - 1] |= 1 << (y - 1), g[y - 1] |= 1 << (x - 1);
    return g;
}

// treewidth = min over elimination orders of the largest degree at elimination: DP over the eliminated set
int treewidth_dp(int n, const Adj &g) {
    vector<int> best(1 << n, n);
    best[0] = 0;
    for (int S = 0; S < (1 << n); ++S)
        for (int v = 0; v < n; ++v) {
            if (S >> v & 1) continue;
            int seen = 1 << v, nb = 0;  // neighbors of v after eliminating S: reached through S only
            vector<int> st{v};
            while (!st.empty()) {
                int x = st.back();
                st.pop_back();
                for (int y = 0; y < n; ++y)
                    if ((g[x] >> y & 1) && !(seen >> y & 1)) {
                        seen |= 1 << y;
                        if (S >> y & 1) st.push_back(y);
                        else ++nb;
                    }
            }
            best[S | 1 << v] = min(best[S | 1 << v], max(best[S], nb));
        }
    return best[(1 << n) - 1];
}

// four disjoint connected vertex sets, every two joined by an edge
bool has_k4_minor(int n, const Adj &g) {
    auto connected_set = [&](int S) {
        int seen = S & -S;
        for (bool grow = true; grow;) {
            grow = false;
            for (int x = 0; x < n; ++x)
                if ((seen >> x & 1) && (g[x] & S & ~seen)) seen |= g[x] & S, grow = true;
        }
        return seen == S;
    };
    int total = 1;
    for (int i = 0; i < n; ++i) total *= 5;
    for (int code = 0; code < total; ++code) {
        int part[5] = {0, 0, 0, 0, 0}, c = code;
        for (int v = 0; v < n; ++v, c /= 5) part[c % 5] |= 1 << v;
        bool ok = true;
        for (int i = 0; i < 4 && ok; ++i) ok = part[i] && (i == 0 || part[i - 1] < part[i]) && connected_set(part[i]);
        for (int i = 0; i < 4 && ok; ++i) {
            int around = 0;
            for (int x = 0; x < n; ++x)
                if (part[i] >> x & 1) around |= g[x];
            for (int j = 0; j < 4; ++j) ok &= i == j || (around & part[j]);
        }
        if (ok) return true;
    }
    return false;
}

bool no_cut_vertex(int n, const Adj &g) {  // connected, and connected after deleting any vertex
    for (int del = -1; del < n; ++del) {
        int all = (1 << n) - 1;
        if (del >= 0) all &= ~(1 << del);
        int seen = all & -all;
        for (bool grow = true; grow;) {
            grow = false;
            for (int x = 0; x < n; ++x)
                if ((seen >> x & 1) && (g[x] & all & ~seen)) seen |= g[x] & all, grow = true;
        }
        if (seen != all) return false;
    }
    return true;
}

void check_treewidth(int n, const vector<pair<int, int>> &e) {
    Adj g = masks(n, e);
    bool tw2 = treewidth_at_most_2(n, e);
    assert(tw2 == (treewidth_dp(n, g) <= 2));
    assert(tw2 == !has_k4_minor(n, g));
    if (tw2 && n >= 2) assert((int)e.size() <= 2 * n - 3);
    SPDecomp sp;
    for (int s = 1; s <= n; ++s)
        for (int t = s + 1; t <= n; ++t) {
            bool sp_st = sp.build(n, e, s, t);
            if (n == 2) {
                assert(sp_st == !e.empty());
                continue;
            }
            auto plus = e;
            if (!(g[s - 1] >> (t - 1) & 1)) plus.push_back({s, t});
            assert(sp_st == (no_cut_vertex(n, masks(n, plus)) && treewidth_at_most_2(n, plus)));
        }
}

void check_tree(const SPDecomp &sp, int m, int s, int t) {
    vector<int> parents(sp.nodes.size(), 0);
    for (int id = 0; id < (int)sp.nodes.size(); ++id) {
        const auto &nd = sp.nodes[id];
        if (id < m) {
            assert(nd.type == 'E');
            continue;
        }
        assert(nd.type == 'S' || nd.type == 'P');
        assert(nd.l < id && nd.r < id);
        ++parents[nd.l], ++parents[nd.r];
        auto L = sp.nodes[nd.l], R = sp.nodes[nd.r];
        auto same = [](int a, int b, int c, int d) { return (a == c && b == d) || (a == d && b == c); };
        if (nd.type == 'P') assert(same(L.a, L.b, nd.a, nd.b) && same(R.a, R.b, nd.a, nd.b));
        else assert(same(L.a, L.b, nd.a, nd.mid) && same(R.a, R.b, nd.mid, nd.b));
    }
    for (int id = 0; id < (int)sp.nodes.size(); ++id) assert(parents[id] == (id == sp.root ? 0 : 1));
    const auto &rt = sp.nodes[sp.root];
    assert((rt.a == s && rt.b == t) || (rt.a == t && rt.b == s));
    assert((int)sp.nodes.size() == 2 * m - 1);  // every reduction removes exactly one edge
}

int main() {
    // 1. grown graphs
    for (int it = 0; it < 3000; ++it) {
        Grown g = grow(rnd(0, 12), it % 2);
        SPDecomp sp;
        assert(sp.build(g.n, g.e, g.s, g.t));
        check_tree(sp, (int)g.e.size(), g.s, g.t);
        if (g.n <= 14) {
            vector<long long> w(g.n + 1);
            for (int v = 1; v <= g.n; ++v) w[v] = rnd(0, 20);
            assert(max_independent_set(sp, w) == brute_mis(g.n, g.e, w));
        }
        // swapping the terminals for two other vertices usually breaks it; compare with the naive reducer
        int a = rnd(1, g.n), b = rnd(1, g.n);
        if (a != b) assert(sp.build(g.n, g.e, a, b) == naive_sp(g.n, g.e, a, b));
    }
    // 2. random multigraphs
    int yes2 = 0;
    for (int it = 0; it < 20000; ++it) {
        int n = rnd(2, 7), m = rnd(1, 10);
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) {
            int x = rnd(1, n), y = rnd(1, n);
            if (x != y) e.push_back({x, y});
        }
        if (e.empty()) continue;
        int s = rnd(1, n), t = rnd(1, n);
        if (s == t) continue;
        SPDecomp sp;
        bool got = sp.build(n, e, s, t);
        assert(got == naive_sp(n, e, s, t));
        vector<char> seen(n + 1, 0);
        for (auto [x, y] : e) seen[x] = seen[y] = 1;
        if (count(seen.begin() + 1, seen.end(), 1) == n) assert(got == random_order_sp(n, e, s, t));
        if (got) ++yes2, check_tree(sp, (int)e.size(), s, t);
    }
    assert(yes2 > 500);
    // 3. simple connected graphs against the APC definition
    int yes3 = 0, tot3 = 0;
    for (int it = 0; it < 20000; ++it) {
        int n = rnd(3, 8);
        vector<pair<int, int>> e;
        for (int x = 1; x <= n; ++x)
            for (int y = x + 1; y <= n; ++y)
                if (rng() % 100 < (unsigned)rnd(15, 60)) e.push_back({x, y});
        if (!connected(n, e)) continue;
        SPDecomp sp;
        bool got = sp.build(n, e, 1, n);
        assert(got == well_designed(n, e));
        yes3 += got, ++tot3;
    }
    for (int it = 0; it < 2000; ++it) {  // grown simple graphs relabeled so that the terminals are 1 and n
        Grown g = grow(rnd(1, 6), true);
        vector<int> mp(g.n + 1);
        vector<int> rest;
        for (int v = 1; v <= g.n; ++v)
            if (v != g.s && v != g.t) rest.push_back(v);
        mp[g.s] = 1, mp[g.t] = g.n;
        for (int i = 0; i < (int)rest.size(); ++i) mp[rest[i]] = i + 2;
        for (auto &[x, y] : g.e) x = mp[x], y = mp[y];
        if (g.n < 3) continue;
        SPDecomp sp;
        assert(sp.build(g.n, g.e, 1, g.n) && well_designed(g.n, g.e));
        ++yes3, ++tot3;
    }
    assert(yes3 > 1000 && tot3 - yes3 > 1000);
    // 4. APC 2026 G samples by brute force over the added edge
    {
        auto answer = [](int n, vector<pair<int, int>> e, vector<long long> w) -> long long {
            SPDecomp sp;
            if (!sp.build(n, e, 1, n)) return -1;
            set<pair<int, int>> has(e.begin(), e.end());
            long long sum = 0;
            for (int i = 1; i <= n; ++i)
                for (int j = i + 1; j <= n; ++j) {
                    if (has.count({i, j}) || has.count({j, i})) continue;
                    e.push_back({i, j});
                    if (sp.build(n, e, 1, n)) sum += w[i] * w[j];
                    e.pop_back();
                }
            return sum;
        };
        assert(answer(4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}}, {0, 1, 2, 3, 4}) == 4);
        assert(answer(3, {{1, 3}, {2, 3}}, {0, 2026, 3, 9}) == -1);
        assert(answer(10, {{7, 10}, {1, 6}, {2, 5}, {4, 7}, {3, 8}, {1, 9}, {4, 6}, {2, 10}, {3, 9}, {5, 9}, {2, 8}},
                      {0, 15, 51, 82, 49, 1, 55, 45, 5, 25, 91}) == 23336);
    }
    // 5. a long path with ladders
    {
        int n = 200000;
        vector<pair<int, int>> e;
        vector<long long> w(n + 1);
        for (int v = 1; v <= n; ++v) w[v] = rnd(0, 1000);
        for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
        for (int v = 1; v + 1 < n; v += 7) e.push_back({v, v + 1});  // parallel copies change nothing
        SPDecomp sp;
        assert(sp.build(n, e, 1, n));
        check_tree(sp, (int)e.size(), 1, n);
        vector<long long> take(n + 1), skip(n + 1);
        take[1] = w[1], skip[1] = 0;
        for (int v = 2; v <= n; ++v) take[v] = skip[v - 1] + w[v], skip[v] = max(take[v - 1], skip[v - 1]);
        assert(max_independent_set(sp, w) == max(take[n], skip[n]));
        e.push_back({1, n / 2});  // a chord keeps it series-parallel
        assert(sp.build(n, e, 1, n));
        e.push_back({n / 3, n - 5});  // two crossing chords make a K4 subdivision
        assert(!sp.build(n, e, 1, n));
    }
    // 6. spanning trees, resistance, degenerate inputs
    for (int it = 0; it < 1500; ++it) {
        Grown g = grow(rnd(0, 9), it % 2);
        if (g.e.size() > 12) continue;
        SPDecomp sp;
        assert(sp.build(g.n, g.e, g.s, g.t));
        auto got = spanning_trees(sp, 1000000007);
        assert(got == brute_trees(g.n, g.e, g.s, g.t));
        assert(fabs(resistance(sp, vector<double>(g.e.size(), 1)) - (double)got.second / got.first) < 1e-9);
        vector<double> r;
        for (size_t i = 0; i < g.e.size(); ++i) r.push_back(rnd(1, 50) / 10.0);
        assert(fabs(resistance(sp, r) - laplacian_resistance(g.n, g.e, r, g.s, g.t)) < 1e-7);
    }
    {
        SPDecomp sp;
        assert(sp.build(2, {{1, 2}}, 1, 2) && sp.build(2, {{1, 2}, {2, 1}, {1, 2}}, 2, 1));
        assert(!sp.build(2, {}, 1, 2));                                   // no edge
        assert(!sp.build(2, {{1, 2}}, 1, 1));                             // s = t
        assert(!sp.build(3, {{1, 2}, {2, 3}, {3, 1}}, 1, 1));             // s = t on a cycle
        assert(!sp.build(2, {{1, 2}, {1, 1}}, 1, 2));                     // a loop
        assert(!sp.build(3, {{1, 2}}, 1, 2));                             // an isolated vertex
        assert(!sp.build(5, {{1, 2}, {3, 4}, {4, 5}, {5, 3}}, 1, 2));     // a separate cycle
        vector<pair<int, int>> diamond{{1, 2}, {1, 3}, {2, 3}, {2, 4}, {3, 4}};
        assert(!sp.build(4, diamond, 1, 4) && sp.build(4, diamond, 2, 3) && sp.build(4, diamond, 1, 2));
        assert(treewidth_at_most_2(4, diamond));
    }
    // 7. treewidth <= 2 and the choice of terminals
    for (int n = 1; n <= 5; ++n) {
        vector<pair<int, int>> all;
        for (int x = 1; x <= n; ++x)
            for (int y = x + 1; y <= n; ++y) all.push_back({x, y});
        for (int mask = 0; mask < (1 << all.size()); ++mask) {
            vector<pair<int, int>> e;
            for (size_t i = 0; i < all.size(); ++i)
                if (mask >> i & 1) e.push_back(all[i]);
            check_treewidth(n, e);
        }
    }
    for (int it = 0; it < 1500; ++it) {
        int p = rnd(30, 75);
        vector<pair<int, int>> e;
        for (int x = 1; x <= 6; ++x)
            for (int y = x + 1; y <= 6; ++y)
                if (rnd(1, 100) <= p) e.push_back({x, y});
        check_treewidth(6, e);
    }
    puts("series-parallel: all tests passed");
    return 0;
}
