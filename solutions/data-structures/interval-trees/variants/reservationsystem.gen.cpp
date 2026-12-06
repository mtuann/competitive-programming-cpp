// Test generator for AOJ 0360 Reservation System: "a b", N (0 <= N <= 100), then N reservations "s f" with
// 0 <= a < b <= 1000, 0 <= s < f <= 1000, no two existing reservations overlapping (touching is allowed).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  times in 0..12, N up to 5
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 100 reservations of length 10 tiling [0, 1000) (each touching the next), a random new one
// Edge cases:
//   1. sample 1 (touching on both sides: 0)
//   2. sample 2 (1)
//   3. N = 0
//   4. the new reservation inside an existing one
//   5. the new reservation covering every existing one
//   6. a = 0, b = 1000 with N = 0, then with one reservation [999, 1000)
//   7. the new reservation in a gap of exactly its length
//   8. a left subtree whose max_r equals a exactly ([0, 1) touches [1, 12)); the overlap [11, 12) is outside it
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int a, int b, const vector<pair<int, int>> &v) {
    printf("%d %d\n%d\n", a, b, (int)v.size());
    for (auto [s, f] : v) printf("%d %d\n", s, f);
}

bool edge(int c) {
    switch (c) {
        case 1: print(5, 7, {{1, 4}, {4, 5}, {7, 10}}); break;
        case 2: print(3, 7, {{7, 10}, {1, 4}, {4, 5}}); break;
        case 3: print(0, 1000, {}); break;
        case 4: print(3, 4, {{0, 2}, {2, 10}, {10, 11}}); break;
        case 5: print(0, 1000, {{5, 6}, {100, 200}, {999, 1000}}); break;
        case 6: print(0, 1000, {{999, 1000}}); break;
        case 7: print(4, 6, {{0, 4}, {6, 9}}); break;
        case 8: print(1, 12, {{11, 12}, {0, 1}}); break;
        default: return false;
    }
    return true;
}

// Disjoint reservations: cut [0, T] at random points and keep some pieces.
vector<pair<int, int>> random_set(int T, int maxN) {
    vector<int> cuts = {0, T};
    for (int i = rnd(0, 2 * maxN); i > 0; --i) cuts.push_back(rnd(0, T));
    sort(cuts.begin(), cuts.end());
    cuts.erase(unique(cuts.begin(), cuts.end()), cuts.end());
    vector<pair<int, int>> v;
    for (size_t i = 0; i + 1 < cuts.size() && (int)v.size() < maxN; ++i)
        if (rng() % 2) v.push_back({cuts[i], cuts[i + 1]});
    shuffle(v.begin(), v.end(), rng);
    return v;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        vector<pair<int, int>> v;
        for (int i = 0; i < 100; ++i) v.push_back({10 * i, 10 * i + 10});
        shuffle(v.begin(), v.end(), rng);
        int a = rnd(0, 999);
        print(a, rnd(a + 1, 1000), v);
        return 0;
    }
    int a = rnd(0, 11);
    print(a, rnd(a + 1, 12), random_set(12, 5));
    return 0;
}
