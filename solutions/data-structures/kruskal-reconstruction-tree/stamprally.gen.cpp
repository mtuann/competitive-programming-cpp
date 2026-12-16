// Test generator for AtCoder AGC002 D Stamp Rally.
// Limits: 3 <= N <= 10^5, N - 1 <= M <= 10^5, 1 <= a_i < b_i <= N, the graph is connected,
// 1 <= Q <= 10^5, 1 <= x < y <= N, 3 <= z <= N. (Parallel edges are not excluded by the statement.)
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N = 3..7, a random spanning tree plus 0..4 extra edges (parallel edges allowed), shuffled,
//          Q = 1..8 random queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = Q = 10^5; by (seed - 1) % 3: a random spanning tree plus extra edges in random order;
//          a path 1-2-...-N given in order (KRT of depth N - 1) with z = N; a path whose edges come in
//          reverse order, queries with x and y far apart
// Edge cases:
//   1. the sample
//   2. N = 3, a path 1-2, 2-3: every query needs edge 2 or less
//   3. z = N on a star whose centre edge to y comes last
//   4. x and y in the same component before the answer: the shared node must be counted once
//   5. parallel edges and an edge inside a component that creates no node
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Qr { int x, y, z; };
void print(int n, const vector<pair<int, int>>& es, const vector<Qr>& qs) {
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto [a, b] : es) out += to_string(min(a, b)) + " " + to_string(max(a, b)) + "\n";
    out += to_string(qs.size()) + "\n";
    for (auto& q : qs) out += to_string(q.x) + " " + to_string(q.y) + " " + to_string(q.z) + "\n";
    fputs(out.c_str(), stdout);
}
pair<int, int> two(int n) {  // x < y
    int x = rnd(1, n), y = rnd(1, n - 1);
    if (y >= x) ++y;
    return {min(x, y), max(x, y)};
}
vector<pair<int, int>> connected(int n, int m) {
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    vector<pair<int, int>> es;
    for (int i = 2; i <= n; ++i) es.push_back({lab[i], lab[rnd(1, i - 1)]});
    while ((int)es.size() < m) es.push_back(two(n));
    shuffle(es.begin(), es.end(), rng);
    return es;
}
vector<Qr> queries(int n, int q) {
    vector<Qr> qs;
    for (int i = 0; i < q; ++i) {
        auto [x, y] = two(n);
        qs.push_back({x, y, rnd(3, n)});
    }
    return qs;
}

bool edge(int id) {
    switch (id) {
    case 1:
        print(5, {{2, 3}, {4, 5}, {1, 2}, {1, 3}, {1, 4}, {1, 5}},
              {{2, 4, 3}, {2, 4, 4}, {2, 4, 5}, {1, 3, 3}, {1, 3, 4}, {1, 3, 5}});
        return true;
    case 2: print(3, {{1, 2}, {2, 3}}, {{1, 2, 3}, {1, 3, 3}, {2, 3, 3}}); return true;
    case 3: print(5, {{1, 2}, {1, 3}, {1, 4}, {1, 5}}, {{2, 5, 5}, {2, 3, 5}, {1, 5, 3}}); return true;
    case 4: print(6, {{1, 2}, {2, 3}, {4, 5}, {3, 4}, {5, 6}}, {{1, 3, 3}, {1, 3, 4}, {1, 2, 4}, {2, 3, 6}}); return true;
    case 5: print(4, {{1, 2}, {1, 2}, {2, 3}, {1, 3}, {3, 4}}, {{1, 2, 3}, {1, 4, 3}, {2, 4, 4}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    if (mode == "max") {
        const int N = 100000, M = 100000, Q = 100000;
        int shape = (int)((seed - 1) % 3);
        if (shape == 0) {
            print(N, connected(N, M), queries(N, Q));
            return 0;
        }
        vector<pair<int, int>> es;
        for (int i = 1; i < N; ++i) es.push_back({i, i + 1});
        if (shape == 2) reverse(es.begin(), es.end());
        es.push_back({1, N});
        vector<Qr> qs;
        for (int i = 0; i < Q; ++i) {
            if (shape == 1) {
                auto [x, y] = two(N);
                qs.push_back({x, y, N});
            } else {
                int x = rnd(1, 10), y = rnd(N - 9, N);
                qs.push_back({x, y, rnd(3, N)});
            }
        }
        print(N, es, qs);
        return 0;
    }
    int n = rnd(3, 7);
    print(n, connected(n, n - 1 + rnd(0, 4)), queries(n, rnd(1, 8)));
    return 0;
}
