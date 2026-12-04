// Test generator for Luogu P4843 清理雪道: a DAG on 2 <= n <= 100 places, distinct targets per place, every place
// touches at least one slope. Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..6, at most 10 slopes (the brute force tries every subset of slopes)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100. By seed % 4: every pair i < j joined (4950 slopes); two layers of 50 fully joined (answer
//          2500); a long chain plus random shortcuts; a random sparse DAG.
// Edge cases:
//   1. the statement sample (4)
//   2. n = 2, one slope (1)
//   3. a chain 1 -> 2 -> ... -> 10 (1)
//   4. a star 1 -> 2..10 (9 runs: no two slopes on one run)
//   5. a diamond 1 -> 2, 1 -> 3, 2 -> 4, 3 -> 4 (2)
//   6. two separate slopes 1 -> 2 and 3 -> 4 (2)
//   7. vertex numbers not in topological order: 5 -> 1 -> 4 -> 2, 3 -> 1 (2)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// adj[i] = targets of place i (1-based); places without slopes get one to keep "every place touches a slope"
void print(int n, vector<vector<int>> adj) {
    string out = to_string(n) + "\n";
    for (int i = 1; i <= n; ++i) {
        out += to_string(adj[i].size());
        for (int a : adj[i]) out += " " + to_string(a);
        out += "\n";
    }
    fputs(out.c_str(), stdout);
}

// a DAG given on the order 1..n, relabeled by a random permutation; isolated places get an edge to fix them
void emit(int n, vector<pair<int, int>> es) {
    vector<int> deg(n + 1, 0);
    for (auto &e : es) deg[e.first]++, deg[e.second]++;
    for (int v = 1; v <= n; ++v)
        if (!deg[v]) {
            int w = v < n ? v + 1 : v - 1;
            es.push_back(v < w ? make_pair(v, w) : make_pair(w, v));
            deg[v]++, deg[w]++;
        }
    vector<int> p(n + 1);
    iota(p.begin(), p.end(), 0);
    shuffle(p.begin() + 1, p.end(), rng);
    sort(es.begin(), es.end());
    es.erase(unique(es.begin(), es.end()), es.end());
    vector<vector<int>> adj(n + 1);
    for (auto &e : es) adj[p[e.first]].push_back(p[e.second]);
    for (auto &a : adj) shuffle(a.begin(), a.end(), rng);
    print(n, adj);
}

bool edge(int c) {
    switch (c) {
        case 1: print(8, {{}, {3}, {7}, {4, 5}, {8}, {8}, {}, {6, 5}, {}}); break;
        case 2: print(2, {{}, {2}, {}}); break;
        case 3: {
            vector<vector<int>> a(11);
            for (int i = 1; i < 10; ++i) a[i] = {i + 1};
            print(10, a);
            break;
        }
        case 4: {
            vector<vector<int>> a(11);
            for (int i = 2; i <= 10; ++i) a[1].push_back(i);
            print(10, a);
            break;
        }
        case 5: print(4, {{}, {2, 3}, {4}, {4}, {}}); break;
        case 6: print(4, {{}, {2}, {}, {4}, {}}); break;
        case 7: print(5, {{}, {4}, {}, {1}, {2}, {1}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> es;
    if (mode == "max") {
        int n = 100, kind = seed % 4;
        if (kind == 0)
            for (int i = 1; i <= n; ++i)
                for (int j = i + 1; j <= n; ++j) es.push_back({i, j});
        if (kind == 1)
            for (int i = 1; i <= 50; ++i)
                for (int j = 51; j <= 100; ++j) es.push_back({i, j});
        if (kind == 2) {
            for (int i = 1; i < n; ++i) es.push_back({i, i + 1});
            for (int k = 0; k < 2000; ++k) {
                int a = (int)rnd(1, n - 1), b = (int)rnd(a + 1, n);
                es.push_back({a, b});
            }
        }
        if (kind == 3)
            for (int k = 0; k < 300; ++k) {
                int a = (int)rnd(1, n - 1), b = (int)rnd(a + 1, n);
                es.push_back({a, b});
            }
        emit(n, es);
        return 0;
    }
    int n = (int)rnd(2, 6), m = (int)rnd(1, 8);
    for (int k = 0; k < m; ++k) {
        int a = (int)rnd(1, n - 1), b = (int)rnd(a + 1, n);
        es.push_back({a, b});
    }
    emit(n, es);
    return 0;
}
