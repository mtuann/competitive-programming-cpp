// Test generator for LOJ 116 (maximum s-t flow with lower bounds): 2 <= n <= 202, 1 <= m <= 9999, s != t, no loops,
// no repeated edge, 0 <= lower <= upper <= 10^5. Edges never enter s or leave t, so every flow value is >= 0 (the
// usual reading of "source" and "sink"; with such edges a negative value could be the answer).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..5, m 1..6, bounds <= 3. Odd seeds plant a flow (s-t paths plus cycles) and put lower <= f <= upper
//          around it (feasible); even seeds use random bounds (often infeasible).
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 202, m = 9999, a planted flow made of many s-t paths and cycles. By seed % 3: half the edges tight
//          (lower = upper = f); loose bounds up to 10^5; lower = 0 everywhere.
// Edge cases:
//   1. the statement sample (43)
//   2. n = 2, one edge s -> t with [3, 5] (5)
//   3. n = 2, one edge s -> t with [0, 0] (0)
//   4. a path whose second edge needs more than the first allows (infeasible)
//   5. a cycle 2 -> 3 -> 2 forced to 4 units in the middle of the network (5)
//   6. vertex 3 must receive 5 but can send only 4 (infeasible)
//   7. a forced edge s -> 2 with [3, 3] and a dead edge s -> t with [0, 0] (3)
//   8. a chain 1 -> 2 -> ... -> 202 with lower = upper = 10^5 (100000)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Ed { int u, v; long long l, h; };
void print(int n, int s, int t, const vector<Ed> &es) {
    string out = to_string(n) + " " + to_string(es.size()) + " " + to_string(s) + " " + to_string(t) + "\n";
    for (auto &e : es) out += to_string(e.u) + " " + to_string(e.v) + " " + to_string(e.l) + " " + to_string(e.h) + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print(10, 9, 10, {{9, 1, 17, 18}, {9, 2, 12, 13}, {9, 3, 11, 12}, {1, 5, 3, 4}, {1, 6, 6, 7}, {1, 7, 7, 8}, {2, 5, 9, 10}, {2, 6, 2, 3},
                                  {2, 7, 0, 1}, {3, 5, 3, 4}, {3, 6, 1, 2}, {3, 7, 6, 7}, {5, 10, 16, 17}, {6, 10, 10, 11}, {7, 10, 14, 15}}); break;
        case 2: print(2, 1, 2, {{1, 2, 3, 5}}); break;
        case 3: print(2, 2, 1, {{2, 1, 0, 0}}); break;
        case 4: print(3, 1, 3, {{1, 2, 0, 1}, {2, 3, 2, 3}}); break;
        case 5: print(4, 1, 4, {{1, 2, 0, 5}, {2, 3, 4, 4}, {3, 2, 4, 4}, {3, 4, 0, 9}, {2, 4, 0, 0}}); break;
        case 6: print(4, 1, 4, {{1, 2, 0, 10}, {2, 4, 0, 10}, {1, 3, 5, 6}, {3, 4, 0, 4}}); break;
        case 7: print(3, 1, 3, {{1, 2, 3, 3}, {2, 3, 0, 10}, {1, 3, 0, 0}}); break;
        case 8: {
            vector<Ed> es;
            for (int v = 1; v < 202; ++v) es.push_back({v, v + 1, 100000, 100000});
            print(202, 1, 202, es);
            break;
        }
        default: return false;
    }
    return true;
}

// m random distinct edges u -> v with u != v, v != s, u != t
vector<Ed> edges(int n, int s, int t, int m) {
    vector<Ed> es;
    set<pair<int, int>> seen;
    long long cap = (long long)(n - 1) * (n - 1) - 1;  // pairs that respect the rules, roughly
    m = (int)min<long long>(m, max(1LL, cap));
    int tries = 0;
    while ((int)es.size() < m && tries++ < 100 * m + 100) {
        int u = (int)rnd(1, n), v = (int)rnd(1, n);
        if (u == v || v == s || u == t || seen.count({u, v})) continue;
        seen.insert({u, v});
        es.push_back({u, v, 0, 0});
    }
    return es;
}

// planted flow: walks from s that end at t (s-t paths) or come back to a visited vertex (cycles)
vector<long long> plant(int n, int s, int t, const vector<Ed> &es, int tries, long long amount) {
    vector<vector<int>> out(n + 1);
    for (int i = 0; i < (int)es.size(); ++i) out[es[i].u].push_back(i);
    vector<long long> f(es.size(), 0);
    while (tries--) {
        int start = rnd(0, 1) ? s : (int)rnd(1, n);
        vector<int> path, pos(n + 1, -1), verts{start};
        pos[start] = 0;
        int u = start;
        bool ok = false;
        for (int step = 0; step < n + 1 && !out[u].empty(); ++step) {
            int id = out[u][rnd(0, (long long)out[u].size() - 1)];
            path.push_back(id);
            u = es[id].v;
            if (start == s && u == t) { ok = true; break; }
            if (pos[u] >= 0) {  // a cycle: keep only its edges
                path.erase(path.begin(), path.begin() + pos[u]);
                ok = true;
                break;
            }
            pos[u] = (int)verts.size();
            verts.push_back(u);
        }
        if (!ok || path.empty()) continue;
        long long x = rnd(1, amount);
        for (int id : path) f[id] += x;
    }
    return f;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 202, s = (int)rnd(1, n), t;
        do t = (int)rnd(1, n); while (t == s);
        vector<Ed> es = edges(n, s, t, 9999);
        vector<long long> f = plant(n, s, t, es, 30000, 40);
        int kind = seed % 3;
        for (size_t i = 0; i < es.size(); ++i) {
            long long x = min(f[i], 100000LL);
            if (x != f[i]) { fputs("planted flow too large\n", stderr); return 1; }
            if (kind == 0 && rnd(0, 1)) es[i].l = es[i].h = x;
            else if (kind == 1) es[i].l = rnd(0, x), es[i].h = rnd(x, 100000);
            else es[i].l = 0, es[i].h = rnd(x, 100000);
        }
        print(n, s, t, es);
        return 0;
    }
    int n = (int)rnd(2, 5), s = (int)rnd(1, n), t;
    do t = (int)rnd(1, n); while (t == s);
    vector<Ed> es = edges(n, s, t, (int)rnd(1, 6));
    if (seed % 2) {
        vector<long long> f = plant(n, s, t, es, 4, 2);
        for (size_t i = 0; i < es.size(); ++i) {
            es[i].l = max(0LL, f[i] - rnd(0, 1));
            es[i].h = min(f[i] + rnd(0, 2), max(3LL, f[i]));
        }
    } else {
        for (auto &e : es) e.l = rnd(0, 2), e.h = rnd(e.l, 3);
    }
    print(n, s, t, es);
    return 0;
}
