// Test generator for Luogu P6240 好吃的题目 (1 <= n <= 4e4, 1 <= m <= 2e5, 1 <= h_i, t_i <= 200,
// 1 <= w_i <= 1e7, 1 <= l <= r <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..10, m = 1..8, heat 1..8, taste 1..20, t = 1..20, random ranges
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 4e4, m = 2e5; shape by seed % 3: 0 random items and queries; 1 every heat 1 and taste 1e7
//          (answers up to 2e9, the int limit) with long ranges and t = 200; 2 queries [1, n] and [i, i] only
// Edge cases:
//   1. n = 1, one query whose t is smaller than the only heat (answer 0)
//   2. t at least the total heat of the range (take everything)
//   3. queries that end exactly at the root's midpoint, or start right after it, and single items
//   4. the first sample of P6240: 566 484 489 495 202
//   5. the page's worked example: (2,3) (3,4) (1,2) (2,2), queries (1,4,4) (2,3,3) (1,2,4) (3,4,2) -> 6 4 4 2
//   6. 200 items of heat 1 and taste 1e7, query [1, 200] with t = 200: answer 2e9
//   7. equal copies of one query, and every query [1, n]
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Q { int l, r, t; };

void print(const vector<int>& h, const vector<int>& w, const vector<Q>& qs) {
    string out = to_string(h.size()) + " " + to_string(qs.size()) + "\n";
    for (size_t i = 0; i < h.size(); ++i) out += to_string(h[i]) + (i + 1 == h.size() ? "\n" : " ");
    for (size_t i = 0; i < w.size(); ++i) out += to_string(w[i]) + (i + 1 == w.size() ? "\n" : " ");
    for (auto q : qs) out += to_string(q.l) + " " + to_string(q.r) + " " + to_string(q.t) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({5}, {9}, {{1, 1, 4}}); return true;
        case 2: print({3, 1, 4, 1, 5}, {2, 7, 1, 8, 2}, {{1, 5, 200}, {2, 4, 6}, {3, 3, 4}}); return true;
        // n = 7: the root's mid is 4; [1, 4] and [4, 4] end at it, [5, 7] starts right after it
        case 3: print({2, 3, 1, 2, 4, 1, 3}, {3, 4, 2, 2, 6, 1, 5}, {{1, 4, 5}, {4, 4, 2}, {5, 7, 4}, {1, 1, 2}, {7, 7, 3}, {3, 6, 7}}); return true;
        case 4: print({10, 31, 36, 30, 36, 24, 29, 29}, {59, 152, 284, 202, 282, 156, 277, 212},
                      {{3, 5, 81}, {4, 5, 75}, {7, 8, 71}, {1, 3, 92}, {4, 4, 95}}); return true;
        case 5: print({2, 3, 1, 2}, {3, 4, 2, 2}, {{1, 4, 4}, {2, 3, 3}, {1, 2, 4}, {3, 4, 2}}); return true;
        case 6: print(vector<int>(200, 1), vector<int>(200, 10000000), {{1, 200, 200}, {1, 100, 200}, {50, 50, 1}}); return true;
        case 7: print({4, 2, 6, 3, 5, 1}, {5, 3, 8, 4, 6, 2}, {{2, 5, 9}, {2, 5, 9}, {1, 6, 9}, {1, 6, 1}, {1, 6, 21}}); return true;
        default: return false;
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> h, w;
    vector<Q> qs;
    if (mode == "max") {
        const int n = 40000, m = 200000;
        int shape = (int)(seed % 3);
        for (int i = 0; i < n; ++i) {
            h.push_back(shape == 1 ? 1 : (int)rnd(1, 200));
            w.push_back(shape == 1 ? 10000000 : (int)rnd(1, 10000000));
        }
        for (int j = 0; j < m; ++j) {
            int l, r;
            if (shape == 2) {
                int i = (int)rnd(1, n);
                l = j % 2 ? 1 : i, r = j % 2 ? n : i;
            } else {
                l = (int)rnd(1, shape == 1 ? 1000 : n), r = (int)rnd(l, n);
            }
            qs.push_back({l, r, shape == 1 ? 200 : (int)rnd(1, 200)});
        }
        print(h, w, qs);
        return 0;
    }
    int n = (int)rnd(1, 10), m = (int)rnd(1, 8);
    for (int i = 0; i < n; ++i) h.push_back((int)rnd(1, 8)), w.push_back((int)rnd(1, 20));
    for (int j = 0; j < m; ++j) {
        int l = (int)rnd(1, n), r = (int)rnd(l, n);
        qs.push_back({l, r, (int)rnd(1, 20)});
    }
    print(h, w, qs);
    return 0;
}
