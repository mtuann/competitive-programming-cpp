// Test generator for Codeforces 1093G - Multidimensional Queries.
// Limits: 1 <= n <= 2 * 10^5, 1 <= k <= 5, coordinates in [-10^6, 10^6], 1 <= q <= 2 * 10^5,
// at least one query of type 2.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, k in 1..5, coordinates in -5..5, q <= 10 (the last query is always type 2)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2 * 10^5, k = 5; by (seed - 1) % 3: random coordinates and half updates;
//          only type 2 queries over [1, n] with corner points (answer 10^7); random with k = 1
// Edge cases:
//   1. n = 1: the only pair is a point with itself (answer 0, also after an update)
//   2. the statement sample
//   3. k = 5, two opposite corners (-10^6)^5 and (10^6)^5 (answer 10^7, the largest possible)
//   4. k = 3, l = r queries mixed with updates on the same index
//   5. k = 2, all points equal, then one update moves one point (answers 0, then the distance)
//   6. k = 4: the farthest pair needs a mixed sign pattern (+, -, +, -)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string out;
void line(const vector<long long> &v) {
    for (size_t i = 0; i < v.size(); ++i) out += to_string(v[i]) + (i + 1 < v.size() ? " " : "\n");
}

bool edge(int id) {
    const long long M = 1000000;
    switch (id) {
    case 1: out = "1 3\n1 -2 3\n3\n2 1 1\n1 1 5 5 5\n2 1 1\n"; return true;
    case 2: out = "5 2\n1 2\n2 3\n3 4\n4 5\n5 6\n7\n2 1 5\n2 1 3\n2 3 5\n1 5 -1 -2\n2 1 5\n1 4 -1 -2\n2 1 5\n"; return true;
    case 3:
        out = "2 5\n";
        line({-M, -M, -M, -M, -M});
        line({M, M, M, M, M});
        out += "3\n2 1 2\n2 1 1\n2 2 2\n";
        return true;
    case 4: out = "3 3\n1 2 3\n-4 5 -6\n7 -8 9\n6\n2 2 2\n1 2 0 0 0\n2 2 2\n2 1 2\n1 2 7 -8 9\n2 2 3\n"; return true;
    case 5: out = "4 2\n3 3\n3 3\n3 3\n3 3\n4\n2 1 4\n1 3 -3 6\n2 1 4\n2 3 3\n"; return true;
    case 6: out = "4 4\n0 0 0 0\n5 -5 5 -5\n4 4 4 4\n-1 1 -1 1\n3\n2 1 4\n2 1 2\n2 2 4\n"; return true;
    }
    return false;
}

int main(int argc, char **argv) {
    int seed = argc > 1 ? atoi(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 41);
    if (mode == "edge") {
        if (!edge(seed)) return 3;
        fputs(out.c_str(), stdout);
        return 0;
    }
    int n, k, q, shape = 0;
    long long C;
    if (mode == "max") {
        n = q = 200000;
        shape = (seed - 1) % 3;
        k = shape == 2 ? 1 : 5;
        C = 1000000;
    } else {
        n = (int)rnd(1, 8);
        k = (int)rnd(1, 5);
        q = (int)rnd(1, 10);
        C = 5;
    }
    out = to_string(n) + " " + to_string(k) + "\n";
    auto point = [&](int i) {
        vector<long long> p(k);
        for (auto &x : p) x = (shape == 1) ? ((i % 2) ? C : -C) : rnd(-C, C);
        return p;
    };
    for (int i = 0; i < n; ++i) line(point(i));
    out += to_string(q) + "\n";
    for (int t = 0; t < q; ++t) {
        bool update = shape != 1 && t + 1 < q && rnd(0, 1) == 0;
        if (update) {
            vector<long long> v = {1, rnd(1, n)};
            for (auto x : point((int)rnd(0, 1))) v.push_back(x);
            line(v);
        } else if (shape == 1) {
            line({2, 1, n});
        } else {
            long long l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            line({2, l, r});
        }
    }
    fputs(out.c_str(), stdout);
    return 0;
}
