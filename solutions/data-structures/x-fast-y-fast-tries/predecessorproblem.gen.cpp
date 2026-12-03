// Generator for Predecessor Problem (Library Checker): ./gen <seed> [small|edge|max]
// Input: N Q (1 <= N <= 1e7, 1 <= Q <= 1e6), a 0/1 string of length N, then Q lines "c k" with 0 <= k < N.
// Edge cases (./gen k edge, k = 1..7; exit code 3 after the last):
//   1. N = 1: insert, erase, every query on the only key
//   2. N = 64 (exactly one word), all ones, erase from both ends, queries everywhere
//   3. N = 65 (a second word with one bit), keys 0 and 64 only
//   4. N = 4097 (64^2 + 1, a third level), keys at word and block boundaries 63, 64, 4095, 4096
//   5. N = 262145 (64^3 + 1), all zeros, then two far-apart keys: queries must climb every level
//   6. N = 5000, all ones, erase every key in a random order with queries in between
//   7. N = 3000, insert and erase the same few keys repeatedly (words that become empty and refill)
// Max: N = 1e7, Q = 1e6 in three shapes by seed: random string and queries; all zeros and sparse
// inserts (long climbs); all ones and erases with queries.
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], 0, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    int n;
    string t;
    vector<pair<int, int>> qs;
    auto rnd = [&](int m) { return (int)(rng() % (unsigned long long)m); };
    auto all_queries = [&](int k) { qs.push_back({2, k}), qs.push_back({3, k}), qs.push_back({4, k}); };
    if (mode == "edge") {
        if (seed == 1) {
            n = 1, t = "0";
            all_queries(0), qs.push_back({0, 0}), all_queries(0), qs.push_back({1, 0}), all_queries(0);
        } else if (seed == 2) {
            n = 64, t = string(64, '1');
            for (int i = 0; i < 20; i++) qs.push_back({1, i}), qs.push_back({1, 63 - i}), all_queries(rnd(64));
            for (int k = 0; k < 64; k++) all_queries(k);
        } else if (seed == 3) {
            n = 65, t = string(65, '0'), t[0] = t[64] = '1';
            for (int k = 0; k < 65; k++) all_queries(k);
            qs.push_back({1, 64});
            for (int k = 0; k < 65; k += 8) all_queries(k);
        } else if (seed == 4) {
            n = 4097, t = string(n, '0');
            for (int k : {63, 64, 4095, 4096}) t[k] = '1';
            for (int k : {0, 62, 63, 64, 65, 127, 128, 4032, 4094, 4095, 4096}) all_queries(k);
            qs.push_back({1, 4096}), qs.push_back({1, 63});
            for (int k : {0, 62, 63, 64, 65, 4095, 4096}) all_queries(k);
        } else if (seed == 5) {
            n = 262145, t = string(n, '0');
            for (int k : {0, 131072, 262144}) all_queries(k);
            qs.push_back({0, 5}), qs.push_back({0, 262140});
            for (int k : {0, 5, 6, 131072, 262139, 262140, 262144}) all_queries(k);
        } else if (seed == 6) {
            n = 5000, t = string(n, '1');
            vector<int> p(n);
            for (int i = 0; i < n; i++) p[i] = i;
            for (int i = n - 1; i > 0; i--) swap(p[i], p[rnd(i + 1)]);
            for (int i = 0; i < n; i++) {
                qs.push_back({1, p[i]});
                if (i % 7 == 0) all_queries(rnd(n));
            }
            all_queries(0), all_queries(n - 1);
        } else if (seed == 7) {
            n = 3000, t = string(n, '0');
            int keys[4] = {64, 127, 128, 2999};
            for (int r = 0; r < 300; r++) qs.push_back({rnd(2), keys[rnd(4)]}), all_queries(rnd(n));
        } else return 3;
    } else if (mode == "max") {
        n = 10000000;
        int q = 1000000, shape = (int)(seed % 3);
        t.assign(n, shape == 2 ? '1' : '0');
        if (shape == 0)
            for (int i = 0; i < n; i++) t[i] = rng() & 1 ? '1' : '0';
        for (int i = 0; i < q; i++) {
            int c = shape == 0 ? rnd(5) : shape == 1 ? (rnd(4) == 0 ? 0 : 3 + rnd(2)) : (rnd(2) == 0 ? 1 : 2 + rnd(3));
            qs.push_back({c, rnd(n)});
        }
    } else {
        n = 1 + rnd(140);
        t.assign(n, '0');
        int dens = rnd(4);
        for (int i = 0; i < n; i++) t[i] = rnd(8) < dens ? '1' : '0';
        int q = 1 + rnd(30);
        for (int i = 0; i < q; i++) qs.push_back({rnd(5), rnd(n)});
    }
    printf("%d %d\n%s\n", n, (int)qs.size(), t.c_str());
    for (auto& [c, k] : qs) printf("%d %d\n", c, k);
    return 0;
}
