// Test generator for Kattis Cheese, If You Please: 1 <= n, m <= 50 (n cheeses, m blends), 0 <= w_i <= 500
// (integers), percentages 0.0..100.0 with one decimal that sum to 100.0 per blend, profit 0.00..10.00.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 4 cheeses, m <= 4 blends (the brute force enumerates vertices exactly), percentages often
//          multiples of 10 (ties and degenerate vertices)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (all m <= 4)
//   max    n = m = 50; shape by seed % 4: 0 dense random blends, stocks 1..500; 1 sparse blends (1 to 3
//          cheeses each); 2 degenerate: equal stocks, percentages in multiples of 10, repeated blends; 3 a third
//          of the stocks 0 and half of the profits 0, blends over 1 to 5 cheeses
// Edge cases:
//   1. n = m = 1: one blend of 100% of the only cheese
//   2. every stock 0: the answer is 0.00
//   3. every profit 0.00: the answer is 0.00
//   4. sample 1 (920.00)
//   5. sample 2 (1000.00)
//   6. two identical blends with different profits (the cheaper one must stay at 0)
//   7. a blend needs 0.1% of a cheese with stock 0: that blend is blocked completely
//   8. degenerate vertex: 4 blends, 3 cheeses with equal stock, three rows tight at once
//   9. maximum stock 500 and profit 10.00 everywhere, 4 blends over 4 cheeses (large values)
//  10. the exact optimum lies on a half penny (0.025): either rounding is accepted
//  11. n = 50 cheeses, m = 1 blend spread over all of them
//  12. tiny percentages: 99.9% / 0.1% splits
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// A blend over the cheeses in `use`: tenths of a percent that sum to 1000; step = granularity in tenths.
vector<int> blend(int n, const vector<int>& use, int step) {
    vector<int> p(n, 0);
    int units = 1000 / step, k = (int)use.size();
    vector<int> cuts;
    for (int i = 0; i + 1 < k; ++i) cuts.push_back((int)rnd(0, units));
    cuts.push_back(0);
    cuts.push_back(units);
    sort(cuts.begin(), cuts.end());
    for (int i = 0; i < k; ++i) p[use[i]] = (cuts[i + 1] - cuts[i]) * step;
    return p;
}
vector<int> all_of(int n) { vector<int> v(n); for (int i = 0; i < n; ++i) v[i] = i; return v; }

void print(const vector<int>& w, const vector<vector<int>>& p, const vector<int>& t) {
    int n = (int)w.size(), m = (int)t.size();
    printf("%d %d\n", n, m);
    for (int i = 0; i < n; ++i) printf("%d%c", w[i], i + 1 < n ? ' ' : '\n');
    for (int j = 0; j < m; ++j) {
        for (int i = 0; i < n; ++i) printf("%d.%d ", p[j][i] / 10, p[j][i] % 10);
        printf("%d.%02d\n", t[j] / 100, t[j] % 100);
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<int> w, t;
    vector<vector<int>> p;
    if (mode == "edge") {
        switch (seed) {
            case 1: w = {500}; p = {{1000}}; t = {1000}; break;
            case 2: w = {0, 0, 0}; p = {{500, 500, 0}, {0, 500, 500}}; t = {320, 280}; break;
            case 3: w = {100, 150, 100}; p = {{500, 500, 0}, {0, 500, 500}}; t = {0, 0}; break;
            case 4: w = {100, 150, 100}; p = {{500, 500, 0}, {0, 500, 500}}; t = {320, 280}; break;
            case 5: w = {100, 150, 100}; p = {{500, 500, 0}, {0, 400, 600}}; t = {320, 280}; break;
            case 6: w = {200, 300}; p = {{300, 700}, {300, 700}, {1000, 0}}; t = {500, 450, 100}; break;
            case 7: w = {500, 0}; p = {{999, 1}, {1000, 0}}; t = {1000, 10}; break;
            case 8: w = {100, 100, 100}; p = {{500, 500, 0}, {0, 500, 500}, {500, 0, 500}, {333, 333, 334}}; t = {100, 100, 100, 150}; break;
            case 9: w = {500, 500, 500, 500}; p = {{250, 250, 250, 250}, {1000, 0, 0, 0}, {0, 500, 500, 0}, {100, 200, 300, 400}}; t = {1000, 1000, 1000, 1000}; break;
            case 10: w = {1}; p = {{400}}; t = {1}; break;
            case 11: {
                w.assign(50, 0);
                for (auto& v : w) v = (int)rnd(1, 500);
                p = {vector<int>(50, 0)};
                for (int i = 0; i < 50; ++i) p[0][i] = 20;   // 2.0% each
                t = {(int)rnd(1, 1000)};
                break;
            }
            case 12: w = {500, 3, 7}; p = {{999, 1, 0}, {999, 0, 1}, {1, 999, 0}}; t = {1000, 999, 500}; break;
            default: return 3;
        }
        print(w, p, t);
        return 0;
    }
    int n, m;
    if (mode == "max") {
        n = m = 50;
        int shape = (int)(seed % 4);
        w.assign(n, 0);
        for (auto& v : w) v = shape == 2 ? 300 : shape == 3 && rnd(0, 2) == 0 ? 0 : (int)rnd(shape == 0 ? 1 : 0, 500);
        for (int j = 0; j < m; ++j) {
            if (shape == 1 || shape == 3) {
                vector<int> use = all_of(n);
                shuffle(use.begin(), use.end(), rng);
                use.resize(rnd(1, shape == 1 ? 3 : 5));
                p.push_back(blend(n, use, 1));
            } else if (shape == 2 && j > 0 && rnd(0, 1)) {
                p.push_back(p[rnd(0, j - 1)]);
            } else {
                p.push_back(blend(n, all_of(n), shape == 2 ? 100 : 1));
            }
            t.push_back(shape == 3 && rnd(0, 1) ? 0 : shape == 2 ? (int)rnd(1, 10) * 100 : (int)rnd(0, 1000));
        }
    } else {
        n = (int)rnd(1, 4);
        m = (int)rnd(1, 4);
        w.assign(n, 0);
        for (auto& v : w) v = rnd(0, 4) ? (int)rnd(0, 500) : 0;
        int step = rnd(0, 1) ? 100 : 1;
        for (int j = 0; j < m; ++j) {
            vector<int> use = all_of(n);
            shuffle(use.begin(), use.end(), rng);
            use.resize(rnd(1, n));
            p.push_back(blend(n, use, step));
            t.push_back(rnd(0, 5) ? (int)rnd(0, 1000) : 0);
        }
    }
    print(w, p, t);
}
