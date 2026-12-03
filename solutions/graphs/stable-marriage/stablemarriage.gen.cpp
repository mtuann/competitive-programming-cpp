// Test generator for UVa 1175 Ladies' Choice (t datasets; n <= 1000; n girls' lists, then n boys' lists, each a
// permutation of 1..n, best first; a blank line before each dataset).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1 <= t <= 3 datasets with 1 <= n <= 7 random lists
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 2, n = 1000; shape by seed % 4: 0 random, 1 identical lists on both sides (n (n + 1) / 2 proposals),
//          2 the cyclic worst case (n^2 - n + 1 proposals), 3 every girl has the same list, boys random
// Edge cases:
//   1. n = 1
//   2. the sample (answer 1 2 5 3 4)
//   3. n = 2 with two stable matchings: the girl-optimal one differs from the boy-optimal one (answer 1 2)
//   4. every girl's first choice is a different boy (no rejection; answer = first choices)
//   5. identical lists on both sides, n = 6 (answer i -> i)
//   6. every girl ranks the boys 1..n, every boy ranks the girls n..1, n = 6 (answer girl i -> boy n + 1 - i)
//   7. the cyclic worst case, n = 7 (43 proposals)
//   8. the 3 x 3 Latin square with three stable matchings (girl-optimal = first choices)
//   9. two datasets in one input: n = 1 and n = 2 (blank-line handling)
//  10. three datasets of n = 4 (random, fixed seed)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
using Lists = vector<vector<int>>;  // lists[x - 1] = permutation of 1..n

Lists random_lists(int n) {
    Lists l(n, vector<int>(n));
    for (auto &x : l) {
        iota(x.begin(), x.end(), 1);
        shuffle(x.begin(), x.end(), rng);
    }
    return l;
}
Lists same(int n, bool reversed = false) {
    Lists l(n, vector<int>(n));
    for (auto &x : l) {
        iota(x.begin(), x.end(), 1);
        if (reversed) reverse(x.begin(), x.end());
    }
    return l;
}
void cyclic(int n, Lists &G, Lists &B) {
    G.assign(n, {});
    B.assign(n, {});
    for (int p = 1; p <= n; ++p) {
        for (int k = 0; k < n - 1; ++k) G[p - 1].push_back((p - 1 + k) % (n - 1) + 1);
        G[p - 1].push_back(n);
    }
    for (int a = 1; a <= n; ++a)
        for (int k = 0; k < n; ++k) B[a - 1].push_back((a + k) % n + 1);
}

struct Data {
    Lists G, B;
};
void print(const vector<Data> &ds) {
    cout << ds.size() << '\n';
    for (const auto &d : ds) {
        cout << '\n' << d.G.size() << '\n';
        for (const Lists *l : {&d.G, &d.B})
            for (const auto &x : *l)
                for (size_t k = 0; k < x.size(); ++k) cout << x[k] << (k + 1 < x.size() ? ' ' : '\n');
    }
}

bool edge(int c) {
    vector<Data> ds(1);
    Data &d = ds[0];
    switch (c) {
        case 1: d = {{{1}}, {{1}}}; break;
        case 2:
            d = {{{1, 2, 3, 5, 4}, {5, 2, 4, 3, 1}, {3, 5, 1, 2, 4}, {3, 4, 2, 1, 5}, {4, 5, 1, 2, 3}},
                 {{2, 5, 4, 1, 3}, {3, 2, 4, 1, 5}, {1, 2, 4, 3, 5}, {4, 1, 2, 5, 3}, {5, 3, 2, 4, 1}}};
            break;
        case 3: d = {{{1, 2}, {2, 1}}, {{2, 1}, {1, 2}}}; break;
        case 4: d = {{{3, 1, 2, 4}, {1, 2, 3, 4}, {4, 3, 2, 1}, {2, 4, 1, 3}}, same(4)}; break;
        case 5: d = {same(6), same(6)}; break;
        case 6: d = {same(6), same(6, true)}; break;
        case 7: cyclic(7, d.G, d.B); break;
        case 8: d = {{{1, 2, 3}, {2, 3, 1}, {3, 1, 2}}, {{2, 3, 1}, {3, 1, 2}, {1, 2, 3}}}; break;
        case 9: ds = {{{{1}}, {{1}}}, {{{2, 1}, {1, 2}}, {{1, 2}, {2, 1}}}}; break;
        case 10:
            rng.seed(10);
            ds.clear();
            for (int k = 0; k < 3; ++k) ds.push_back({random_lists(4), random_lists(4)});
            break;
        default: return false;
    }
    print(ds);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Data> ds;
    if (mode == "max") {
        int n = 1000;
        for (int k = 0; k < 2; ++k) {
            Data d;
            switch (seed % 4) {
                case 0: d = {random_lists(n), random_lists(n)}; break;
                case 1: d = {same(n), same(n)}; break;
                case 2: cyclic(n, d.G, d.B); break;
                case 3: d = {same(n), random_lists(n)}; break;
            }
            ds.push_back(d);
        }
    } else {
        int t = 1 + rng() % 3;
        for (int k = 0; k < t; ++k) {
            int n = 1 + rng() % 7;
            ds.push_back({random_lists(n), random_lists(n)});
        }
    }
    print(ds);
    return 0;
}
