// Test generator for VN SPOJ QOS: n nodes, m one-way channels "u v c" (u != v, at most one channel
// per ordered pair, 1 <= c < 100), target t, k <= 10^9; print the k-th QoS path (delay <= Tmin + Cmin)
// in lexicographic order, or -1. Limits: n <= 10^3, m <= 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..7, m >= 1 random channels; by seed % 3: delays 1..3 (many QoS paths), delays
//          1..99, or only channels u -> v with u < v and delays 1..2; k 1..12 (often past the number of QoS paths)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, m = 10^5; by seed % 3: random channels with delays 1..2 and k <= 100 (about 100-150
//          QoS paths), every delay 99 except a few 98 (Cmin = 98: the largest slack table) and
//          k = 1, or 9 layers of 111 nodes joined by delay-1 channels plus backward channels,
//          t in the last layer and k = 10^9 (the path counts must be capped)
// Edge cases:
//   1. the statement sample (4 / 1 2 4 7)
//   2. t = 1: the one-node path (1 / 1), and k = 2 gives -1
//   3. t unreachable from 1 (-1)
//   4. the sample with k = 3, the number of QoS paths (the last one: 1 5 6 7)
//   5. a path with delay exactly Tmin + Cmin (counted) next to one with Tmin + Cmin + 1 (not)
//   6. a cycle 1 -> 2 -> 1 next to the target (every walk around it exceeds the bound; 1 3)
//   7. a longer QoS path through a smaller node comes first (1 2 4 9 before 1 3 9)
//   8. the sample with k = 4, one past the number of QoS paths (-1)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef tuple<int, int, int> E;

void print(int n, int t, long long k, vector<E> es) {
    string out = to_string(n) + " " + to_string(es.size()) + " " + to_string(t) + " " + to_string(k) + "\n";
    for (auto &[u, v, c] : es) out += to_string(u) + " " + to_string(v) + " " + to_string(c) + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    vector<E> sample = {{1, 2, 1}, {1, 5, 1}, {2, 3, 1}, {2, 4, 1}, {3, 7, 2}, {4, 7, 2}, {5, 6, 1}, {6, 7, 1}};
    switch (c) {
        case 1: print(7, 7, 2, sample); break;
        case 2: print(3, 1, (rng() & 1) + 1, {{1, 2, 5}, {2, 3, 5}, {3, 1, 5}}); break;
        case 3: print(4, 4, 1, {{1, 2, 1}, {2, 3, 1}, {4, 1, 1}}); break;
        case 4: print(7, 7, 3, sample); break;
        case 5: print(5, 5, 1, {{1, 2, 2}, {2, 5, 2}, {1, 3, 2}, {3, 5, 4}, {1, 4, 3}, {4, 5, 4}}); break;
        case 6: print(3, 3, 2, {{1, 2, 1}, {2, 1, 1}, {1, 3, 3}, {2, 3, 1}}); break;
        case 7: print(9, 9, 1, {{1, 3, 1}, {3, 9, 1}, {1, 2, 1}, {2, 4, 1}, {4, 9, 1}}); break;
        case 8: print(7, 7, 4, sample); break;
        default: return false;
    }
    return true;
}

// m distinct ordered pairs u != v accepted by ok(u, v)
template <class F>
vector<E> random_edges(int n, int m, int cmin, int cmax, F ok) {
    set<pair<int, int>> used;
    vector<E> es;
    int tries = 0;
    while ((int)es.size() < m && ++tries < 50 * m + 1000) {
        int u = (int)rnd(1, n), v = (int)rnd(1, n);
        if (u == v || !ok(u, v) || !used.insert({u, v}).second) continue;
        es.push_back({u, v, (int)rnd(cmin, cmax)});
    }
    return es;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    auto any = [](int, int) { return true; };
    if (mode == "max") {
        int n = 1000, m = 100000, kind = seed % 3;
        long long k;
        vector<E> es;
        int t;
        if (kind == 0) {
            es = random_edges(n, m, 1, 2, any), k = rnd(1, 100), t = (int)rnd(2, n);
        } else if (kind == 1) {
            es = random_edges(n, m, 99, 99, any), k = 1, t = (int)rnd(2, n);
            for (int i = 0; i < 10; ++i) get<2>(es[rnd(0, m - 1)]) = 98;
        } else {
            // node 1, then layers of 111 nodes (2..112, 113..223, ...): every channel to the next
            // layer has delay 1, so every 1 -> t path through the layers is shortest and their
            // number is far beyond 10^9; the rest are backward channels with delays 1..99
            auto layer = [](int v) { return v == 1 ? -1 : (v - 2) / 111; };
            es = random_edges(n, 90000, 1, 1, [&](int u, int v) { return layer(v) == layer(u) + 1; });
            auto back = random_edges(n, m - (int)es.size(), 1, 99, [&](int u, int v) { return layer(v) < layer(u); });
            es.insert(es.end(), back.begin(), back.end());
            k = 1000000000, t = (int)rnd(2 + 8 * 111, n);
        }
        shuffle(es.begin(), es.end(), rng);
        print(n, t, k, es);
        return 0;
    }
    int n = (int)rnd(2, 7), kind = seed % 3;
    int m = (int)rnd(1, n * (n - 1));
    vector<E> es;
    if (kind == 0) es = random_edges(n, m, 1, 3, any);
    else if (kind == 1) es = random_edges(n, m, 1, 99, any);
    else es = random_edges(n, m, 1, 2, [](int u, int v) { return u < v; });
    print(n, (int)rnd(1, n), rnd(1, 12), es);
}
