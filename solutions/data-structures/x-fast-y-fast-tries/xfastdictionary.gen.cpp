// Generator for X-Fast Dictionary (repo benchmark): ./gen <seed> [small|edge|max]
// Input: q (1 <= q <= 2e5), then q lines "op x", op in + - ? < >, 0 <= x < 2^31.
// Edge cases (./gen k edge, k = 1..6; exit code 3 after the last):
//   1. queries on the empty set, then one key and queries on both sides of it
//   2. the bounds 0 and 2^31 - 1: inserted, queried with < and >, erased
//   3. keys 2^b - 1, 2^b, 2^b + 1 for every b: neighbors that differ in one high bit
//   4. 300 increasing keys, every key and gap queried, then erased in increasing order with queries
//   5. the same as 4 in decreasing order
//   6. insert / erase the same five keys again and again (prefixes that disappear and come back)
// Max: q = 2e5 in three shapes by seed: random keys; one cluster of width 2e5; increasing keys with
// erases of old keys (a sliding window).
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
    const long long TOP = (1LL << 31) - 1;
    vector<pair<char, long long>> ops;
    const char* qry = "?<>";
    auto ask = [&](long long x) { for (int i = 0; i < 3; i++) ops.push_back({qry[i], x}); };
    if (mode == "edge") {
        if (seed == 1) {
            ask(0), ask(TOP), ask(77), ops.push_back({'+', 77});
            for (long long x : {0LL, 76LL, 77LL, 78LL, TOP}) ask(x);
        } else if (seed == 2) {
            ops.push_back({'+', 0}), ops.push_back({'+', TOP});
            for (long long x : {0LL, 1LL, TOP - 1, TOP}) ask(x);
            ops.push_back({'-', 0}), ask(1), ops.push_back({'-', TOP}), ask(1);
        } else if (seed == 3) {
            vector<long long> ks;
            for (int b = 1; b < 31; b++)
                for (int d = -1; d <= 1; d++) ks.push_back((1LL << b) + d);
            for (size_t i = 0; i < ks.size(); i += 2) ops.push_back({'+', ks[i]});
            for (long long k : ks) ask(k);
        } else if (seed == 4 || seed == 5) {
            for (int i = 0; i < 300; i++) ops.push_back({'+', 3LL * (seed == 4 ? i : 299 - i)});
            for (int x = 0; x < 900; x += 2) ask(x);
            for (int i = 0; i < 300; i++) ops.push_back({'-', 3LL * (seed == 4 ? i : 299 - i)}), ask(3LL * 150 + 1);
        } else if (seed == 6) {
            long long ks[5] = {0, 1, 1LL << 20, (1LL << 20) + 1, TOP};
            for (int r = 0; r < 400; r++) ops.push_back({rng() % 2 ? '+' : '-', ks[rng() % 5]}), ask(ks[rng() % 5]);
        } else return 3;
    } else if (mode == "max") {
        int q = 200000, shape = (int)(seed % 3);
        for (int i = 0; i < q; i++) {
            const char* all = "+++-?<>";
            char op = all[rng() % 7];
            long long x;
            if (shape == 0) x = (long long)(rng() % (TOP + 1));
            else if (shape == 1) x = 1000000000LL + (long long)(rng() % 200000);
            else x = op == '-' ? (long long)i * 7000 - 7000LL * 500 : (long long)i * 7000 + (long long)(rng() % 7000);
            if (x < 0) x = 0;
            ops.push_back({op, x});
        }
    } else {
        int q = 1 + (int)(rng() % 30);
        long long range = 1 + (long long)(rng() % 40), base = rng() % 2 ? 0 : TOP - range + 1;
        for (int i = 0; i < q; i++) ops.push_back({"+-?<>"[rng() % 5], base + (long long)(rng() % range)});
    }
    printf("%d\n", (int)ops.size());
    for (auto& [c, x] : ops) printf("%c %lld\n", c, x);
    return 0;
}
