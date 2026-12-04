// Test generator for the Decision Stump Benchmark (repo benchmark; limits fixed by the note):
// 1 <= n <= 1e5, 1 <= d <= 5, labels +1 / -1, integer features |x| <= 1e9. Prints "n d", then n lines "y x_1 .. x_d".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, d <= 3, values in [-4, 4] (many ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 4: 0 d = 1 random labels; 1 d = 5, feature 3 predicts the label with
//          10% noise; 2 d = 5, every value equal (no threshold helps); 3 d = 2, values in [-1e9, 1e9]
//          with long runs of equal values carrying both labels
// Edge cases:
//   1. n = 1: the answer is 0
//   2. all labels +1: the answer is 0 (t below every value)
//   3. one feature, all values equal, 3 positives and 2 negatives: the answer is 2
//   4. perfectly separable on feature 2 only, in reverse order (s = -1 needed)
//   5. labels alternate along the values 1..10 (+1 on odd values): the answer is 4
//   6. equal values with different labels at the best threshold: the answer is 1
//   7. values at +-1e9: the answer is 2
//   8. d = 5 with four useless features (all equal) and one good one
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
using ll = long long;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 41);
    int n, d;
    vector<int> y;
    vector<vector<ll>> x;
    auto add = [&](int lab, vector<ll> v) { y.push_back(lab), x.push_back(v); };
    if (mode == "edge") {
        switch (seed) {
            case 1: d = 2, add(-1, {5, -7}); break;
            case 2: d = 1; for (int i = 0; i < 6; ++i) add(1, {rnd(-9, 9)}); break;
            case 3: d = 1; for (int lab : {1, -1, 1, -1, 1}) add(lab, {4}); break;
            case 4: d = 3; for (int i = 0; i < 8; ++i) add(i < 4 ? -1 : 1, {rnd(-5, 5), 8 - i, 7}); break;
            case 5: d = 1; for (int i = 1; i <= 10; ++i) add(i % 2 ? 1 : -1, {i}); break;
            case 6: d = 1; for (auto [lab, v] : vector<pair<int, int>>{{-1, 1}, {-1, 2}, {1, 3}, {-1, 3}, {1, 3}, {1, 4}, {1, 5}}) add(lab, {v}); break;
            case 7: d = 2; for (int i = 0; i < 6; ++i) add(i % 3 ? 1 : -1, {i % 2 ? 1000000000LL : -1000000000LL, i < 3 ? -1000000000LL : 1000000000LL}); break;
            case 8: d = 5; for (int i = 0; i < 12; ++i) add(i % 4 == 0 ? -1 : 1, {0, 0, 0, i % 4 == 0 ? -i : i, 0}); break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = seed % 4;
        n = 100000, d = shape == 0 ? 1 : shape == 3 ? 2 : 5;
        for (int i = 0; i < n; ++i) {
            vector<ll> v(d);
            int lab = rnd(0, 1) ? 1 : -1;
            for (int j = 0; j < d; ++j) {
                if (shape == 0) v[j] = rnd(-1000000000, 1000000000);
                else if (shape == 1) v[j] = j == 3 ? (lab * (rnd(1, 10) == 1 ? -1 : 1)) * rnd(1, 1000000) : rnd(-1000, 1000);
                else if (shape == 2) v[j] = 7;
                else v[j] = rnd(-20, 20) * 50000000LL;
            }
            add(lab, v);
        }
    } else {
        n = rnd(1, 12), d = rnd(1, 3);
        for (int i = 0; i < n; ++i) {
            vector<ll> v(d);
            for (ll& t : v) t = rnd(-4, 4);
            add(rnd(0, 1) ? 1 : -1, v);
        }
    }
    printf("%d %d\n", (int)x.size(), d);
    for (size_t i = 0; i < x.size(); ++i) {
        printf("%d", y[i]);
        for (ll v : x[i]) printf(" %lld", v);
        printf("\n");
    }
    return 0;
}
