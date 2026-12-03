// Generator for Traffic Lights (CSES 1163): ./gen <seed> [small|edge|max]
// Input: x n (1 <= x <= 1e9, 1 <= n <= 2e5), then n distinct positions 0 < p < x.
// Edge cases (./gen k edge, k = 1..7; exit code 3 after the last):
//   1. x = 2, n = 1: the only possible light
//   2. x = 1e9, lights at 1 and x - 1 (the ends of the range), then the middle
//   3. x = 1000, 300 lights at 1, 2, 3, ... (always the left end of the largest gap)
//   4. x = 1000, 300 lights at x - 1, x - 2, ... (always the right end)
//   5. x = 1e9, lights at the powers of two and their neighbors (2^b - 1, 2^b, 2^b + 1),
//      so neighboring keys differ in one high bit or share all but the last bits
//   6. x = 1e9, 2000 lights in [5e8 - 1000, 5e8 + 1000): one dense cluster, one huge gap on each side
//   7. x = 1e9, binary subdivision: 1023 lights at the midpoints of the largest gaps, answer halves
// Max: n = 2e5, x = 1e9, in four shapes by seed: random; increasing; a cluster of width 4e5; midpoints.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <vector>

using namespace std;

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], 0, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    int x;
    vector<int> p;
    auto distinct_random = [&](int n, int lo, int hi) {  // n distinct values in [lo, hi]
        set<int> s;
        while ((int)s.size() < n) s.insert(lo + (int)(rng() % (unsigned long long)(hi - lo + 1)));
        vector<int> v(s.begin(), s.end());
        shuffle(v.begin(), v.end(), rng);
        return v;
    };
    auto midpoints = [&](int n) {  // split the largest gap in the middle, n times
        set<pair<int, int>> gaps = {{x, 0}};
        vector<int> v;
        while ((int)v.size() < n) {
            auto [len, a] = *gaps.rbegin();
            gaps.erase(prev(gaps.end()));
            if (len < 2) break;
            int m = a + len / 2;
            v.push_back(m);
            gaps.insert({m - a, a});
            gaps.insert({a + len - m, m});
        }
        return v;
    };
    if (mode == "edge") {
        if (seed == 1) x = 2, p = {1};
        else if (seed == 2) x = 1000000000, p = {1, x - 1, x / 2};
        else if (seed == 3 || seed == 4) {
            x = 1000;
            for (int i = 1; i <= 300; i++) p.push_back(seed == 3 ? i : x - i);
        } else if (seed == 5) {
            x = 1000000000;
            set<int> s;
            for (int b = 1; b < 30; b++)
                for (int d : {-1, 0, 1}) {
                    long long v = (1LL << b) + d;
                    if (v > 0 && v < x) s.insert((int)v);
                }
            p.assign(s.begin(), s.end());
            shuffle(p.begin(), p.end(), rng);
        } else if (seed == 6) x = 1000000000, p = distinct_random(2000, 500000000 - 1000, 500000000 + 999);
        else if (seed == 7) x = 1000000000, p = midpoints(1023);
        else return 3;
    } else if (mode == "max") {
        x = 1000000000;
        int n = 200000, shape = (int)(seed % 4);
        if (shape == 0) p = distinct_random(n, 1, x - 1);
        else if (shape == 1) for (int i = 1; i <= n; i++) p.push_back(i * 4999);
        else if (shape == 2) p = distinct_random(n, 300000000, 300400000);
        else p = midpoints(n);
    } else {
        x = 2 + (int)(rng() % 40);
        int n = 1 + (int)(rng() % min(12, x - 1));
        p = distinct_random(n, 1, x - 1);
    }
    printf("%d %d\n", x, (int)p.size());
    for (size_t i = 0; i < p.size(); i++) printf("%d%c", p[i], i + 1 < p.size() ? ' ' : '\n');
    return 0;
}
