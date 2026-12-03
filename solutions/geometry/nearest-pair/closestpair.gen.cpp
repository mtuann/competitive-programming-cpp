// Test generator for AOJ CGL_5_A Closest Pair (2 <= n <= 1e5, real coordinates in [-100, 100] with at most
// 6 digits after the decimal point; duplicates are not excluded by the statement, so they appear).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x y".
//   small  2 <= n <= 10 points with 0, 1 or 6 decimals (by seed % 3), sometimes repeated
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 4: 0 random with 6 decimals; 1 one vertical line x = 0; 2 a 317 x 317
//          grid with spacing 0.6 (ties in x and y); 3 random points rounded to 1 decimal (many duplicates, answer 0)
// Edge cases:
//   1. sample 1
//   2. sample 2
//   3. n = 2 at opposite corners (-100, -100), (100, 100): answer 282.842712...
//   4. two equal points among others (answer 0)
//   5. the closest pair is 0.000001 apart (the smallest possible positive answer)
//   6. every point on one vertical line
//   7. negative coordinates with 6 decimals (scaling and rounding of negatives)
//   8. the closest pair is not adjacent in x order
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// coordinates are kept as integers in units of 1e-6
void print(const vector<pair<long long, long long>> &p) {
    printf("%d\n", (int)p.size());
    auto f = [](long long v) {
        string s = v < 0 ? "-" : "";
        long long a = llabs(v);
        char buf[40];
        snprintf(buf, sizeof buf, "%lld.%06lld", a / 1000000, a % 1000000);
        return s + buf;
    };
    for (auto [x, y] : p) printf("%s %s\n", f(x).c_str(), f(y).c_str());
}

bool edge(int c) {
    const long long U = 1000000, B = 100 * U;
    switch (c) {
        case 1: print({{0, 0}, {U, 0}}); return true;
        case 2: print({{0, 0}, {2 * U, 0}, {U, U}}); return true;
        case 3: print({{-B, -B}, {B, B}}); return true;
        case 4: print({{5 * U, 5 * U}, {-3 * U, 2 * U}, {5 * U, 5 * U}, {7 * U, -U}}); return true;
        case 5: print({{-B, B}, {12345678, -87654321}, {12345679, -87654321}, {B, -B}}); return true;
        case 6: print({{0, 9 * U}, {0, 0}, {0, 4 * U}, {0, 20 * U}, {0, 7 * U}}); return true;
        case 7: print({{-99999999, -99999998}, {-99999997, -99999995}, {-50000001, -1}}); return true;
        case 8: print({{0, 0}, {U, 100 * U / 2}, {2 * U, U}, {3 * U, -40 * U}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long U = 1000000, B = 100 * U;
    vector<pair<long long, long long>> p;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 4;
        if (shape == 1)
            for (int i = 0; i < N; ++i) p.push_back({0, rnd(-B, B)});
        else if (shape == 2)
            for (int x = 0; x < 317 && (int)p.size() < N; ++x)
                for (int y = 0; y < 317 && (int)p.size() < N; ++y) p.push_back({-B + 600000LL * x, -B + 600000LL * y});
        else if (shape == 3)
            for (int i = 0; i < N; ++i) p.push_back({rnd(-1000, 1000) * 100000, rnd(-1000, 1000) * 100000});
        while ((int)p.size() < N) p.push_back({rnd(-B, B), rnd(-B, B)});
    } else {
        int n = rnd(2, 10);
        long long step = seed % 3 == 0 ? U : seed % 3 == 1 ? U / 10 : 1;
        long long r = seed % 3 == 2 ? B : 5 * U;
        for (int i = 0; i < n; ++i) {
            if (i > 0 && rnd(0, 5) == 0) p.push_back(p[rnd(0, i - 1)]);
            else p.push_back({rnd(-r, r) / step * step, rnd(-r, r) / step * step});
        }
    }
    print(p);
    return 0;
}
