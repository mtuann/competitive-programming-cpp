// Test generator for CSES 2101 New Roads Queries (1 <= n, m, q <= 2e5, 1 <= a, b <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..7, m = 1..10, q = 1..8, random roads (loops and repeated roads allowed) and queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = q = 2e5; shape by seed % 3: 0 random roads and queries; 1 a path built in random order
//          (answers spread over all days, many "-1" until the last road joins the halves); 2 two halves joined
//          only by the last road, queries across the halves (every answer is m or a big day)
// Edge cases:
//   1. n = 1, a query (1, 1): answer 0, the road is a loop
//   2. a = b for a city that never gets a road: answer 0, not -1
//   3. never connected: answer -1 for every query
//   4. connected only by the last road (answer m) and by the first road (answer 1)
//   5. repeated roads and loops before the connecting road
//   6. the CSES sample
//   7. queries in both directions (a, b) and (b, a), and the same query twice
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<pair<int, int>>& roads, const vector<pair<int, int>>& qs) {
    string out = to_string(n) + " " + to_string(roads.size()) + " " + to_string(qs.size()) + "\n";
    for (auto [a, b] : roads) out += to_string(a) + " " + to_string(b) + "\n";
    for (auto [a, b] : qs) out += to_string(a) + " " + to_string(b) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print(1, {{1, 1}}, {{1, 1}}); return true;
        case 2: print(3, {{1, 2}}, {{3, 3}, {1, 2}}); return true;
        case 3: print(4, {{1, 2}, {3, 4}, {2, 1}}, {{1, 3}, {2, 4}, {4, 1}}); return true;
        case 4: print(4, {{1, 2}, {3, 4}, {2, 2}, {2, 3}}, {{1, 4}, {1, 2}, {3, 4}}); return true;
        case 5: print(3, {{1, 1}, {1, 2}, {1, 2}, {2, 2}, {2, 3}}, {{1, 3}, {3, 1}}); return true;
        case 6: print(5, {{1, 2}, {2, 3}, {1, 3}, {2, 5}}, {{1, 3}, {3, 4}, {3, 5}}); return true;
        case 7: print(4, {{2, 3}, {1, 4}, {4, 3}}, {{1, 2}, {2, 1}, {1, 2}, {3, 2}}); return true;
        default: return false;
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> roads, qs;
    if (mode == "max") {
        const int n = 200000, m = 200000, q = 200000;
        int shape = (int)(seed % 3);
        if (shape == 0) {
            for (int i = 0; i < m; ++i) roads.push_back({(int)rnd(1, n), (int)rnd(1, n)});
            for (int j = 0; j < q; ++j) qs.push_back({(int)rnd(1, n), (int)rnd(1, n)});
        } else if (shape == 1) {
            vector<int> order(n - 1);
            iota(order.begin(), order.end(), 1);
            for (int i = n - 2; i > 0; --i) swap(order[i], order[rnd(0, i)]);
            for (int i : order) roads.push_back({i, i + 1});
            roads.push_back({1, n});  // m = n roads in total
            for (int j = 0; j < q; ++j) qs.push_back({(int)rnd(1, n), (int)rnd(1, n)});
        } else {
            int h = n / 2;
            for (int i = 0; i < m - 1; ++i) {
                bool left = rnd(0, 1);
                int a = left ? (int)rnd(1, h) : (int)rnd(h + 1, n), b = left ? (int)rnd(1, h) : (int)rnd(h + 1, n);
                roads.push_back({a, b});
            }
            roads.push_back({1, n});
            for (int j = 0; j < q; ++j) qs.push_back({(int)rnd(1, h), (int)rnd(h + 1, n)});
        }
        print(n, roads, qs);
        return 0;
    }
    int n = (int)rnd(1, 7), m = (int)rnd(1, 10), q = (int)rnd(1, 8);
    for (int i = 0; i < m; ++i) roads.push_back({(int)rnd(1, n), (int)rnd(1, n)});
    for (int j = 0; j < q; ++j) qs.push_back({(int)rnd(1, n), (int)rnd(1, n)});
    print(n, roads, qs);
    return 0;
}
