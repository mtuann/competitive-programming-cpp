// Generator for B-Tree Dictionary (repo benchmark): ./gen <seed> [small|edge|max]
// Input: q (1 <= q <= 2e5), then q lines "+ x" or "? x" with |x| <= 1e18.
// Edge cases (./gen k edge, k = 1..5; exit code 3 after the last):
//   1. q = 1, a query on the empty tree
//   2. the same key inserted many times (duplicates ignored), queries around it
//   3. 200 increasing inserts (root splits again and again), every key and every gap queried
//   4. 200 decreasing inserts, the same queries
//   5. keys at the value bounds -1e18 and 1e18, and 0
// Max: q = 2e5 in three shapes by seed: random 60-bit keys; increasing keys; keys in [0, 1000) (mostly duplicates).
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
    vector<pair<char, long long>> ops;
    const long long B = 1000000000000000000LL;
    if (mode == "edge") {
        if (seed == 1) ops = {{'?', 5}};
        else if (seed == 2) {
            for (int i = 0; i < 20; i++) ops.push_back({'+', 7}), ops.push_back({'?', 6 + i % 3});
        } else if (seed == 3 || seed == 4) {
            for (int i = 0; i < 200; i++) ops.push_back({'+', 2 * (seed == 3 ? i : 199 - i)});
            for (int i = -1; i <= 400; i++) ops.push_back({'?', i});
        } else if (seed == 5) {
            ops = {{'+', -B}, {'?', -B}, {'?', B}, {'+', B}, {'?', B}, {'?', 0}, {'+', 0}, {'?', 0}, {'?', B - 1}};
        } else return 3;
    } else if (mode == "max") {
        int q = 200000, shape = (int)(seed % 3);
        for (int i = 0; i < q; i++) {
            char op = rng() % 2 ? '+' : '?';
            long long x = shape == 0 ? (long long)(rng() >> 4) - (1LL << 59) : shape == 1 ? (op == '+' ? i : (long long)(rng() % (i + 1))) : (long long)(rng() % 1000);
            ops.push_back({op, x});
        }
    } else {
        int q = 1 + (int)(rng() % 30), range = 1 + (int)(rng() % 25);
        for (int i = 0; i < q; i++) ops.push_back({rng() % 2 ? '+' : '?', (long long)(rng() % range) - range / 2});
    }
    printf("%d\n", (int)ops.size());
    for (auto& [c, x] : ops) printf("%c %lld\n", c, x);
    return 0;
}
