// Test generator for P6348 Journeys: 1 <= n <= 5 * 10^5, 1 <= m <= 10^5, 1 <= a <= b <= n, 1 <= c <= d <= n,
// every country reachable from P (the statement guarantees it; the generator adds lines (P, P, v, v) until it holds).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..10, m = 1..5 random lines (ranges may overlap and may contain P), then the fix-up lines
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5 * 10^5, m = 10^5; shape by (seed - 1) % 4: 0 random wide lines; 1 a chain of blocks of 5
//          (block k joined to block k + 1, P = 1: distances up to 10^5 - 1); 2 one-country lines plus one wide line;
//          3 lines with a = c, b = d (a range joined to itself) over random ranges
// Edge cases:
//   1. the statement sample
//   2. n = 1, the line (1, 1, 1, 1): prints 0
//   3. n = 2: (1, 1, 2, 2), P = 2
//   4. overlapping ranges: (1, 3, 2, 4), P = 1 (2 and 3 are one road away, 4 too)
//   5. a range joined to itself: (1, 4, 1, 4), P = 3: every other country at 1
//   6. a chain 1-2, 2-3, ..., 7-8 written as one-country lines, P = 8
//   7. one shared helper would be wrong: (1, 2, 5, 6) and (3, 4, 1, 1), P = 3: 2 is at distance 3, not 2
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

struct Line {
    int a, b, c, d;
};
vector<int> dsu;
int find(int x) { return dsu[x] == x ? x : dsu[x] = find(dsu[x]); }

void print(int n, int P, vector<Line> lines) {
    // make every country reachable from P: a..b and c..d are joined into one connected set by a line
    dsu.assign(n + 1, 0);
    iota(dsu.begin(), dsu.end(), 0);
    for (auto &L : lines) {
        int r = find(L.a);
        for (int x = L.a + 1; x <= L.b; ++x) dsu[find(x)] = r;
        for (int y = L.c; y <= L.d; ++y) dsu[find(y)] = r;
    }
    for (int v = 1; v <= n; ++v)
        if (find(v) != find(P)) {
            lines.push_back({P, P, v, v});
            dsu[find(v)] = find(P);
        }
    string out = to_string(n) + ' ' + to_string(lines.size()) + ' ' + to_string(P) + '\n';
    for (auto &L : lines)
        out += to_string(L.a) + ' ' + to_string(L.b) + ' ' + to_string(L.c) + ' ' + to_string(L.d) + '\n';
    fputs(out.c_str(), stdout);
}

pair<int, int> range(int n, int maxw) {
    int l = rnd(1, n), r = min(n, l + rnd(0, maxw - 1));
    return {l, r};
}

bool edge(int id) {
    switch (id) {
    case 1: print(5, 4, {{1, 2, 4, 5}, {5, 5, 4, 4}, {1, 1, 3, 3}}); return true;
    case 2: print(1, 1, {{1, 1, 1, 1}}); return true;
    case 3: print(2, 2, {{1, 1, 2, 2}}); return true;
    case 4: print(4, 1, {{1, 3, 2, 4}}); return true;
    case 5: print(4, 3, {{1, 4, 1, 4}}); return true;
    case 6: {
        vector<Line> ls;
        for (int v = 1; v < 8; ++v) ls.push_back({v, v, v + 1, v + 1});
        print(8, 8, ls);
        return true;
    }
    case 7: print(6, 3, {{1, 2, 5, 6}, {3, 4, 1, 1}}); return true;
    default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Line> lines;
    if (mode == "max") {
        const int n = 500000, m = 100000;
        int shape = (int)((seed - 1) % 4 + 4) % 4, P = rnd(1, n);
        if (shape == 1) {
            P = 1;
            for (int k = 0; k < m; ++k) {
                int a = 5 * k + 1, c = 5 * (k + 1) + 1;
                if (c > n) c = a;  // the last block joins itself
                lines.push_back({a, a + 4, c, c + 4});
            }
            // lines never exceed n because blocks are 5 * 10^5 / 5 = 10^5
        } else {
            for (int k = 0; k < m - 1; ++k) {
                if (shape == 0) {
                    auto [a, b] = range(n, n);
                    auto [c, d] = range(n, n);
                    lines.push_back({a, b, c, d});
                } else if (shape == 2) {
                    int x = rnd(1, n), y = rnd(1, n);
                    lines.push_back({x, x, y, y});
                } else {
                    auto [a, b] = range(n, 1000);
                    lines.push_back({a, b, a, b});
                }
            }
            lines.push_back({1, n, 1, n});  // keeps everything reachable without fix-up lines
        }
        // max inputs are printed directly: the fix-up pass would be too slow for wide ranges
        string out = to_string(n) + ' ' + to_string(lines.size()) + ' ' + to_string(P) + '\n';
        for (auto &L : lines)
            out += to_string(L.a) + ' ' + to_string(L.b) + ' ' + to_string(L.c) + ' ' + to_string(L.d) + '\n';
        fputs(out.c_str(), stdout);
        return 0;
    }
    int n = rnd(1, 10), m = rnd(1, 5), P = rnd(1, n);
    for (int k = 0; k < m; ++k) {
        auto [a, b] = range(n, rnd(1, n));
        auto [c, d] = range(n, rnd(1, n));
        lines.push_back({a, b, c, d});
    }
    print(n, P, lines);
    return 0;
}
