// Generator for Makespan: ./gen <seed> [small|edge|max]
//   small: n in 1..9, m in 1..4, p_i in 1..10 (many ties) or, for one seed in three, in 1..10^9.
//   edge k (k = 1..12), all with n <= 10 so the brute force can run:
//     1  the page's example: m = 3, jobs 5 5 4 4 3 3 3 (OPT 9, LPT 11: the bound is tight)
//     2  m = 1 (one machine: every schedule is optimal)
//     3  m = 6 > n = 4 (each job alone, OPT = p_max)
//     4  7 equal jobs on 3 machines (OPT = 3p)
//     5  one job of 10^9 and five tiny jobs on 3 machines (OPT = p_max)
//     6  1 1 1 1 1 1 3 on 3 machines: list scheduling in input order gives 5 > (4/3 - 1/9) * 3
//     7  Graham's family for m = 2: 3 3 2 2 2 (OPT 6, LPT 7, tight)
//     8  Graham's family for m = 4: 7 7 6 6 5 5 4 4 4 (OPT 12, LPT 15, tight)
//     9  n = 1
//    10  ten jobs of 10^9 on 3 machines (loads overflow 32-bit integers)
//    11  m = n = 10
//    12  8 7 6 5 4 on 2 machines (a perfect partition, OPT 15, LPT 17)
//   max: n near 2 * 10^5, built so that OPT = max(p_max, ceil(sum / m)) (the checker relies on this):
//     seed % 4 == 0  m = 1000, every machine gets random pieces of one common total T (OPT = T = sum / m)
//     seed % 4 == 1  Graham's family for m = 66666, scaled by 1000 (OPT = 3000m = sum / m, LPT tight)
//     seed % 4 == 2  m = n = 2 * 10^5, random p (OPT = p_max)
//     seed % 4 == 3  m = 2, two random halves of equal total, pieces up to 10^9 (OPT = sum / 2)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int m, vector<long long> p) {
    printf("%d %d\n", (int)p.size(), m);
    for (size_t j = 0; j < p.size(); ++j) printf("%lld%c", p[j], j + 1 == p.size() ? '\n' : ' ');
}

// m machines, the first gets `per` random pieces in 1..maxp and sets T; the others are cut to total T.
vector<long long> perfect(int m, int per, long long maxp) {
    vector<long long> p;
    long long t = 0;
    for (int i = 0; i < per; ++i) { long long x = rnd(1, maxp); p.push_back(x); t += x; }
    for (int k = 1; k < m; ++k) {
        long long rem = t;
        while (rem > maxp) { long long x = rnd(1, min(maxp, rem - 1)); p.push_back(x); rem -= x; }
        p.push_back(rem);
    }
    shuffle(p.begin(), p.end(), rng);
    return p;
}

vector<long long> graham(int m, long long scale) {
    vector<long long> p;
    for (int v = 2 * m - 1; v > m; --v) p.push_back(v * scale), p.push_back(v * scale);
    for (int t = 0; t < 3; ++t) p.push_back(m * scale);
    return p;
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], 0, 10) : 1;
    const char* mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const long long G = 1000000000;
    if (!strcmp(mode, "edge")) {
        switch (seed) {
            case 1: print(3, {5, 5, 4, 4, 3, 3, 3}); break;
            case 2: print(1, {4, 9, 1, 7, 7}); break;
            case 3: print(6, {3, 8, 2, 8}); break;
            case 4: print(3, vector<long long>(7, 5)); break;
            case 5: print(3, {G, 1, 2, 3, 4, 5}); break;
            case 6: print(3, {1, 1, 1, 1, 1, 1, 3}); break;
            case 7: print(2, graham(2, 1)); break;
            case 8: print(4, graham(4, 1)); break;
            case 9: print(5, {G}); break;
            case 10: print(3, vector<long long>(10, G)); break;
            case 11: { vector<long long> p(10); for (auto& x : p) x = rnd(1, G); print(10, p); break; }
            case 12: print(2, {8, 7, 6, 5, 4}); break;
            default: return 3;
        }
        return 0;
    }
    if (!strcmp(mode, "max")) {
        switch (seed % 4) {
            case 0: print(1000, perfect(1000, 190, G)); break;
            case 1: { vector<long long> p = graham(66666, 1000); shuffle(p.begin(), p.end(), rng); print(66666, p); break; }
            case 2: { vector<long long> p(200000); for (auto& x : p) x = rnd(1, G); print(200000, p); break; }
            default: print(2, perfect(2, 90000, G)); break;
        }
        return 0;
    }
    int n = (int)rnd(1, 9), m = (int)rnd(1, 4);
    long long hi = seed % 3 == 0 ? G : 10;
    vector<long long> p(n);
    for (auto& x : p) x = rnd(1, hi);
    print(m, p);
    return 0;
}
