// Test generator for acm.sgu.ru 194 Reactor Cooling: N <= 200 nodes, M pipes "i j l c" with at
// most one pipe per pair of nodes (never both directions), no loops, 0 <= l <= c <= 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N 1..5, M <= 6 pipes, small bounds (c <= 3, or the planted flow). Odd seeds plant a circulation (random directed cycles)
//          and put l <= f <= c around it (answer YES); even seeds use random bounds (mostly NO)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 200, every pair of nodes joined (M = 19900) with a random direction, and a planted
//          circulation built from many directed triangles. By seed % 3: bounds tight (l = c = f)
//          on half the pipes; loose bounds up to 10^5; or l = 0 everywhere with c = f on a few
//          pipes. Every max test has a circulation, so the checker rejects NO there.
// Edge cases:
//   1-2. the statement samples (NO, YES)
//   3. N = 1, M = 0 (YES with no numbers)
//   4. a single pipe with l > 0 (NO) and with l = 0 (YES, flow 0)
//   5. a directed triangle forced to 2 by one pipe and capped at 2 by another (YES)
//   6. a directed triangle whose bounds do not overlap (NO)
//   7. a directed triangle with bounds [1, 3] everywhere: the lower bounds already balance (need = 0, YES 1 1 1)
//   8. a triangle forced to exactly 10^5 units (the top of the range)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Pipe { int u, v; long long l, c; };
void print(int n, const vector<Pipe> &ps) {
    string out = to_string(n) + " " + to_string(ps.size()) + "\n";
    for (auto &p : ps)
        out += to_string(p.u) + " " + to_string(p.v) + " " + to_string(p.l) + " " + to_string(p.c) + "\n";
    fputs(out.c_str(), stdout);
}

// random pipes on m distinct pairs (or all pairs when m < 0), random direction
vector<Pipe> pipes(int n, int m) {
    vector<Pipe> ps;
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) rnd(0, 1) ? ps.push_back({a, b, 0, 0}) : ps.push_back({b, a, 0, 0});
    shuffle(ps.begin(), ps.end(), rng);
    if (m >= 0 && m < (int)ps.size()) ps.resize(m);
    return ps;
}

// circulation f on the pipes: sum of random directed cycles of length 3..maxlen
vector<long long> plant(int n, const vector<Pipe> &ps, int tries, int maxlen, long long amount) {
    vector<vector<int>> id(n + 1, vector<int>(n + 1, -1));
    for (int i = 0; i < (int)ps.size(); ++i) id[ps[i].u][ps[i].v] = i;
    vector<long long> f(ps.size(), 0);
    if (n < 3) return f;
    vector<int> perm(n);
    for (int i = 0; i < n; ++i) perm[i] = i + 1;
    while (tries--) {
        int len = (int)rnd(3, min(n, maxlen));
        shuffle(perm.begin(), perm.end(), rng);
        bool ok = true;
        for (int i = 0; i < len && ok; ++i) ok = id[perm[i]][perm[(i + 1) % len]] >= 0;
        if (!ok) continue;
        long long x = rnd(1, amount);
        for (int i = 0; i < len; ++i) f[id[perm[i]][perm[(i + 1) % len]]] += x;
    }
    return f;
}

bool edge(int c) {
    switch (c) {
        case 1: print(4, {{1, 2, 1, 2}, {2, 3, 1, 2}, {3, 4, 1, 2}, {4, 1, 1, 2}, {1, 3, 1, 2}, {4, 2, 1, 2}}); break;
        case 2: print(4, {{1, 2, 1, 3}, {2, 3, 1, 3}, {3, 4, 1, 3}, {4, 1, 1, 3}, {1, 3, 1, 3}, {4, 2, 1, 3}}); break;
        case 3: print(1, {}); break;
        case 4: print(3, {{1, 2, 1, 1}, {2, 3, 0, 0}}); break;
        case 5: print(3, {{1, 2, 2, 5}, {2, 3, 0, 2}, {3, 1, 0, 100000}}); break;
        case 6: print(3, {{1, 2, 3, 5}, {2, 3, 0, 2}, {3, 1, 0, 100000}}); break;
        case 7: print(3, {{1, 2, 1, 3}, {2, 3, 1, 3}, {3, 1, 1, 3}}); break;
        case 8: print(3, {{1, 2, 100000, 100000}, {2, 3, 100000, 100000}, {3, 1, 99999, 100000}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200, kind = seed % 3;
        vector<Pipe> ps = pipes(n, -1);
        vector<long long> f = plant(n, ps, 40000, 3, 30);
        for (size_t i = 0; i < ps.size(); ++i) {
            long long x = f[i];
            if (x > 100000) { fputs("flow too large\n", stderr); return 1; }
            if (kind == 0 && rnd(0, 1)) ps[i].l = ps[i].c = x;
            else if (kind <= 1) ps[i].l = rnd(0, x), ps[i].c = rnd(x, 100000);
            else ps[i].l = 0, ps[i].c = rnd(0, 9) ? rnd(x, 100000) : x;
        }
        print(n, ps);
        return 0;
    }
    int n = (int)rnd(1, 5);
    vector<Pipe> ps = pipes(n, (int)rnd(0, 6));
    if (seed % 2) {
        vector<long long> f = plant(n, ps, 4, 5, 2);
        for (size_t i = 0; i < ps.size(); ++i) {
            ps[i].l = max(0LL, f[i] - rnd(0, 1));
            ps[i].c = min(f[i] + rnd(0, 1), max(3LL, f[i]));
        }
    } else {
        for (auto &p : ps) p.l = rnd(0, 2), p.c = rnd(p.l, 3);
    }
    print(n, ps);
    return 0;
}
