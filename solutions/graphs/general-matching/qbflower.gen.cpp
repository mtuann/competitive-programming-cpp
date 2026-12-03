// Test generator for VN SPOJ QBFLOWER: 2 <= N <= 1000 girls, 1 <= M <= 1000 boys, each boy lists
// two girls; print the fewest boys whose lists cover every girl. Every girl is on some list (the
// statement asks for a cover, so an uncoverable girl is never generated).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N 2..10, M up to 16; random lists that cover every girl; by seed % 3 also repeated
//          pairs and lists naming one girl twice ("a a")
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1000, M = 1000; by seed % 4: one odd cycle of 999 girls plus a pendant girl,
//          333 triangles plus one pendant edge, a random tree plus one edge, or a hidden
//          perfect matching plus 500 random edges; girl numbers and list order are shuffled
// Edge cases:
//   1. the statement sample (2)
//   2. N = 2, one boy (1)
//   3. a star: every boy names girl 1 (N - 1 boys)
//   4. a pentagon (3 = ceil(5 / 2))
//   5. two triangles joined by an edge (3: the matching needs the blossom)
//   6. a girl reachable only through "a a" (that boy is forced)
//   7. a 5-cycle 1-2-6-7-3 plus girl 8 next to 3 and 6 (4): the augmenting path found from girl 8
//      needs the cycle shrunk into a blossom; a search that skips blossoms answers 5
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef pair<int, int> P;

void print(int n, vector<P> es, bool relabel) {
    if (relabel) {
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin() + 1, p.end(), rng);
        for (auto &e : es) e = {p[e.first], p[e.second]};
        shuffle(es.begin(), es.end(), rng);
    }
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &e : es) out += to_string(e.first) + " " + to_string(e.second) + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print(3, {{1, 2}, {2, 3}, {1, 3}}, false); break;
        case 2: print(2, {{2, 1}}, false); break;
        case 3: print(6, {{1, 2}, {3, 1}, {1, 4}, {1, 5}, {6, 1}}, false); break;
        case 4: print(5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 1}}, false); break;
        case 5: print(6, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 6}, {6, 4}}, false); break;
        case 6: print(4, {{1, 2}, {2, 3}, {4, 4}, {3, 1}}, false); break;
        case 7: print(8, {{1, 3}, {3, 8}, {7, 3}, {2, 6}, {4, 5}, {7, 6}, {1, 2}, {8, 6}}, false); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> es;
    if (mode == "max") {
        int n = 1000, kind = seed % 4;
        if (kind == 0) {
            for (int v = 1; v <= 999; ++v) es.push_back({v, v % 999 + 1});
            es.push_back({1000, (int)rnd(1, 999)});
        } else if (kind == 1) {
            for (int t = 0; t < 333; ++t) {
                int a = 3 * t + 1;
                es.push_back({a, a + 1}), es.push_back({a + 1, a + 2}), es.push_back({a + 2, a});
            }
            es.push_back({1000, (int)rnd(1, 999)});
        } else if (kind == 2) {
            for (int v = 2; v <= n; ++v) es.push_back({v, (int)rnd(1, v - 1)});
            es.push_back({(int)rnd(1, n), (int)rnd(1, n)});
        } else {
            // a hidden perfect matching (1,2), (3,4), ... plus 500 random edges (answer 500)
            for (int v = 1; v <= n; v += 2) es.push_back({v, v + 1});
            while ((int)es.size() < 1000) es.push_back({(int)rnd(1, n), (int)rnd(1, n)});
        }
        print(n, es, true);
        return 0;
    }
    int n = (int)rnd(2, 10), kind = seed % 3;
    int m = (int)rnd((n + 1) / 2, 16);
    for (int g = 1; g <= n; ++g) {
        // make sure girl g is listed
        if (kind == 2 && rnd(0, 4) == 0) es.push_back({g, g});
        else {
            int o = (int)rnd(1, n - 1);
            if (o >= g) ++o;
            es.push_back({g, o});
        }
    }
    shuffle(es.begin(), es.end(), rng);
    // keep only as many as still cover everybody, then pad to m
    vector<P> kept;
    vector<int> cnt(n + 1, 0);
    for (auto &e : es) ++cnt[e.first], ++cnt[e.second];
    for (auto &e : es) {
        int need = e.first == e.second ? 2 : 1;  // a list "a a" counts girl a twice
        bool drop = rnd(0, 1) && cnt[e.first] > need && cnt[e.second] > need;
        if (drop) --cnt[e.first], --cnt[e.second];
        else kept.push_back(e);
    }
    while ((int)kept.size() < m) {
        int a = (int)rnd(1, n), b = (int)rnd(1, n);
        if (kind == 1 && !kept.empty() && rnd(0, 2) == 0) {
            kept.push_back(kept[rnd(0, kept.size() - 1)]);
            continue;
        }
        if (a == b && kind != 2) continue;
        kept.push_back({a, b});
    }
    shuffle(kept.begin(), kept.end(), rng);
    print(n, kept, false);
}
