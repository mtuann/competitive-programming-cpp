// Test generator for Luogu P1967 Truck Transport.
// Limits: 1 <= n < 10^4, 1 <= m < 5 * 10^4, 1 <= q < 3 * 10^4, 0 <= z <= 10^5, x != y on every road
// (parallel roads allowed), x != y on every truck.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 2..7, m = 1..10 roads with limits 0..4 (parallel roads, often disconnected), q = 1..8
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 9999, m = 49999, q = 29999; by (seed - 1) % 3: random roads with limits 0..10^5; a path
//          1-2-...-n (KRT of depth n - 1) plus random roads; two halves with no road between them
//          (half of the answers are -1) and limits 0..3
// Edge cases:
//   1. the sample
//   2. n = 2, one road of limit 0: the answer 0 must not become -1
//   3. n = 3, one road 1-2: trucks 1 3 and 3 2 get -1, 2 1 gets the limit
//   4. parallel roads 1-2 with limits 5, 9, 7: the answer is 9
//   5. a triangle where the two-road detour beats the direct road: 1-2 (1), 2-3 (6), 1-3 (5): 1 -> 2 gives 5
//   6. limits 10^5 everywhere on a path of 6 cities
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct R { int x, y, z; };
void print(int n, const vector<R>& rs, const vector<pair<int, int>>& qs) {
    string out = to_string(n) + " " + to_string(rs.size()) + "\n";
    for (auto& r : rs) out += to_string(r.x) + " " + to_string(r.y) + " " + to_string(r.z) + "\n";
    out += to_string(qs.size()) + "\n";
    for (auto& [x, y] : qs) out += to_string(x) + " " + to_string(y) + "\n";
    fputs(out.c_str(), stdout);
}
pair<int, int> pair_in(int lo, int hi) {
    int x = rnd(lo, hi), y = rnd(lo, hi - 1);
    if (y >= x) ++y;
    return {x, y};
}

bool edge(int id) {
    switch (id) {
    case 1: print(4, {{1, 2, 4}, {2, 3, 3}, {3, 1, 1}}, {{1, 3}, {1, 4}, {1, 3}}); return true;
    case 2: print(2, {{1, 2, 0}}, {{1, 2}, {2, 1}}); return true;
    case 3: print(3, {{1, 2, 7}}, {{1, 3}, {3, 2}, {2, 1}}); return true;
    case 4: print(2, {{1, 2, 5}, {2, 1, 9}, {1, 2, 7}}, {{1, 2}}); return true;
    case 5: print(3, {{1, 2, 1}, {2, 3, 6}, {1, 3, 5}}, {{1, 2}, {2, 3}, {1, 3}}); return true;
    case 6: {
        vector<R> rs;
        for (int i = 1; i < 6; ++i) rs.push_back({i, i + 1, 100000});
        print(6, rs, {{1, 6}, {6, 1}, {3, 4}});
        return true;
    }
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    vector<R> rs;
    vector<pair<int, int>> qs;
    if (mode == "max") {
        const int N = 9999, M = 49999, Q = 29999;
        int shape = (int)((seed - 1) % 3);
        if (shape == 1)
            for (int i = 1; i < N; ++i) rs.push_back({i, i + 1, rnd(0, 100000)});
        while ((int)rs.size() < M) {
            if (shape == 2) {
                int h = N / 2;
                auto [x, y] = rnd(0, 1) ? pair_in(1, h) : pair_in(h + 1, N);
                rs.push_back({x, y, rnd(0, 3)});
            } else {
                auto [x, y] = pair_in(1, N);
                rs.push_back({x, y, rnd(0, 100000)});
            }
        }
        for (int i = 0; i < Q; ++i) qs.push_back(pair_in(1, N));
        print(N, rs, qs);
        return 0;
    }
    int n = rnd(2, 7), m = rnd(1, 10), q = rnd(1, 8);
    for (int i = 0; i < m; ++i) {
        auto [x, y] = pair_in(1, n);
        rs.push_back({x, y, rnd(0, 4)});
    }
    for (int i = 0; i < q; ++i) qs.push_back(pair_in(1, n));
    print(n, rs, qs);
    return 0;
}
